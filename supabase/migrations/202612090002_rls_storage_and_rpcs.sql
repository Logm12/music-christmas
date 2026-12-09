-- ============================================================================
-- Secret Playlist — RLS, Storage Bucket & Atomic SECURITY DEFINER RPCs (TIP-003)
-- ============================================================================

-- 1. Enable RLS & revoke direct public privileges on all private tables
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audio_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.song_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playback_links ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.event_settings,
  public.admin_members,
  public.tracks,
  public.audio_assets,
  public.song_requests,
  public.moderation_audit,
  public.rate_limit_windows,
  public.playback_links
FROM PUBLIC, anon, authenticated;

-- Helper to check active BTC admin in RLS policies
CREATE OR REPLACE FUNCTION public.is_active_admin(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_members m
    WHERE m.user_id = p_user_id
      AND m.active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_admin(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_admin(uuid) TO authenticated, service_role;

-- Public read-only RLS ONLY for non-sensitive event_settings & published tracks
-- Note: Public API uses service_role projection; anon direct access is restricted strictly.
DROP POLICY IF EXISTS "anon_read_event_settings" ON public.event_settings;
CREATE POLICY "anon_read_event_settings" ON public.event_settings
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "anon_read_published_tracks" ON public.tracks;
CREATE POLICY "anon_read_published_tracks" ON public.tracks
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

DROP POLICY IF EXISTS "admin_read_own_membership" ON public.admin_members;
CREATE POLICY "admin_read_own_membership" ON public.admin_members
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 2. Private Storage Bucket & Strict Policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'secret-playlist-audio',
  'secret-playlist-audio',
  false,
  20971520,
  ARRAY['audio/mpeg', 'audio/mp3']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 20971520,
    allowed_mime_types = ARRAY['audio/mpeg', 'audio/mp3'];

DROP POLICY IF EXISTS "btc_upload_new_audio_object" ON storage.objects;
CREATE POLICY "btc_upload_new_audio_object" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'secret-playlist-audio'
    AND public.is_active_admin((SELECT auth.uid()))
    AND EXISTS (
      SELECT 1
      FROM public.audio_assets a
      WHERE a.object_path = name
        AND a.status = 'awaiting_upload'
    )
  );

DROP POLICY IF EXISTS "btc_read_audio_object" ON storage.objects;
CREATE POLICY "btc_read_audio_object" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'secret-playlist-audio'
    AND public.is_active_admin((SELECT auth.uid()))
  );

-- Explicitly forbid overwrite/UPDATE by non-service-role clients
DROP POLICY IF EXISTS "deny_update_audio_object" ON storage.objects;
CREATE POLICY "deny_update_audio_object" ON storage.objects
  FOR UPDATE TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- 3. Atomic RPC: Submit Song Request (Idempotency BEFORE closed/track/rate-limit)
CREATE OR REPLACE FUNCTION public.rpc_submit_song_request(
  p_event_id uuid,
  p_idempotency_key uuid,
  p_payload_hash text,
  p_title text,
  p_artist text,
  p_reference_url text,
  p_nickname text,
  p_suggested_track_id uuid,
  p_browser_token_hash text
)
RETURNS TABLE (
  outcome text,
  request_id uuid,
  received_at timestamptz,
  retry_after_seconds integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.song_requests%ROWTYPE;
  v_event public.event_settings%ROWTYPE;
  v_window_start timestamptz;
  v_count integer;
  v_new_id uuid;
  v_new_created timestamptz;
  v_retry integer;
BEGIN
  -- Serialize same idempotency_key per event using advisory transaction lock
  PERFORM pg_advisory_xact_lock(hashtext(p_event_id::text || ':' || p_idempotency_key::text));

  SELECT * INTO v_existing
  FROM public.song_requests
  WHERE event_id = p_event_id
    AND idempotency_key = p_idempotency_key;

  IF FOUND THEN
    IF v_existing.payload_hash = p_payload_hash THEN
      RETURN QUERY SELECT 'replayed'::text, v_existing.id, v_existing.created_at, 0;
      RETURN;
    ELSE
      RETURN QUERY SELECT 'conflict'::text, NULL::uuid, NULL::timestamptz, 0;
      RETURN;
    END IF;
  END IF;

  -- Only NEW transactions check event accepting_requests, suggested track, and rate limit
  SELECT * INTO v_event
  FROM public.event_settings
  WHERE id = p_event_id;

  IF NOT FOUND OR NOT v_event.accepting_requests THEN
    RETURN QUERY SELECT 'submissions_closed'::text, NULL::uuid, NULL::timestamptz, 0;
    RETURN;
  END IF;

  IF p_suggested_track_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.tracks t
      WHERE t.id = p_suggested_track_id
        AND t.event_id = p_event_id
        AND t.status = 'published'
    ) THEN
      RETURN QUERY SELECT 'suggested_track_unavailable'::text, NULL::uuid, NULL::timestamptz, 0;
      RETURN;
    END IF;
  END IF;

  -- Fixed 10-minute (600s) window aligned to epoch
  v_window_start := to_timestamp(floor(extract(epoch FROM now()) / 600) * 600);

  INSERT INTO public.rate_limit_windows (event_id, browser_token_hash, window_start, request_count)
  VALUES (p_event_id, p_browser_token_hash, v_window_start, 0)
  ON CONFLICT (event_id, browser_token_hash, window_start) DO NOTHING;

  SELECT request_count INTO v_count
  FROM public.rate_limit_windows
  WHERE event_id = p_event_id
    AND browser_token_hash = p_browser_token_hash
    AND window_start = v_window_start
  FOR UPDATE;

  IF v_count >= 5 THEN
    v_retry := GREATEST(1, ceil(extract(epoch FROM (v_window_start + interval '600 seconds' - now())))::integer);
    RETURN QUERY SELECT 'rate_limited'::text, NULL::uuid, NULL::timestamptz, v_retry;
    RETURN;
  END IF;

  UPDATE public.rate_limit_windows
  SET request_count = request_count + 1,
      updated_at = now()
  WHERE event_id = p_event_id
    AND browser_token_hash = p_browser_token_hash
    AND window_start = v_window_start;

  INSERT INTO public.song_requests (
    event_id,
    idempotency_key,
    payload_hash,
    title,
    artist,
    reference_url,
    nickname,
    suggested_track_id,
    status
  )
  VALUES (
    p_event_id,
    p_idempotency_key,
    p_payload_hash,
    p_title,
    p_artist,
    p_reference_url,
    p_nickname,
    p_suggested_track_id,
    'pending'
  )
  RETURNING id, created_at INTO v_new_id, v_new_created;

  RETURN QUERY SELECT 'created'::text, v_new_id, v_new_created, 0;
END;
$$;

-- 4. Atomic RPC: Admin Decide Song Request
CREATE OR REPLACE FUNCTION public.rpc_decide_song_request(
  p_actor_user_id uuid,
  p_request_id uuid,
  p_expected_revision integer,
  p_action text,
  p_target_track_id uuid,
  p_draft_title text,
  p_draft_artist text,
  p_draft_version_label text,
  p_internal_note text
)
RETURNS public.song_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.song_requests%ROWTYPE;
  v_track_id uuid;
  v_updated public.song_requests%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_req
  FROM public.song_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: request not found';
  END IF;

  IF v_req.revision <> p_expected_revision THEN
    RAISE EXCEPTION 'REVISION_CONFLICT: request revision mismatch';
  END IF;

  IF p_action = 'accept_existing' THEN
    IF p_target_track_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.tracks WHERE id = p_target_track_id AND event_id = v_req.event_id
    ) THEN
      RAISE EXCEPTION 'NOT_FOUND: target track not found';
    END IF;
    v_track_id := p_target_track_id;

    UPDATE public.song_requests
    SET status = 'accepted',
        track_id = v_track_id,
        internal_note = COALESCE(p_internal_note, internal_note),
        revision = revision + 1,
        decided_by = p_actor_user_id,
        decided_at = now(),
        updated_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_updated;

  ELSIF p_action = 'accept_new_draft' THEN
    INSERT INTO public.tracks (event_id, title, artist, version_label, status)
    VALUES (
      v_req.event_id,
      btrim(p_draft_title),
      btrim(p_draft_artist),
      NULLIF(btrim(COALESCE(p_draft_version_label, '')), ''),
      'draft'
    )
    RETURNING id INTO v_track_id;

    UPDATE public.song_requests
    SET status = 'accepted',
        track_id = v_track_id,
        internal_note = COALESCE(p_internal_note, internal_note),
        revision = revision + 1,
        decided_by = p_actor_user_id,
        decided_at = now(),
        updated_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_updated;

  ELSIF p_action = 'reject' THEN
    UPDATE public.song_requests
    SET status = 'rejected',
        track_id = NULL,
        internal_note = COALESCE(p_internal_note, internal_note),
        revision = revision + 1,
        decided_by = p_actor_user_id,
        decided_at = now(),
        updated_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_updated;

  ELSE
    RAISE EXCEPTION 'VALIDATION_ERROR: unsupported decision action';
  END IF;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (
    v_req.event_id,
    p_actor_user_id,
    'song_request',
    p_request_id,
    p_action,
    jsonb_build_object(
      'previous_status', v_req.status,
      'new_status', v_updated.status,
      'previous_track_id', v_req.track_id,
      'new_track_id', v_updated.track_id,
      'revision', v_updated.revision
    )
  );

  RETURN v_updated;
END;
$$;

-- 5. Atomic RPC: Create Track Draft
CREATE OR REPLACE FUNCTION public.rpc_create_track_draft(
  p_actor_user_id uuid,
  p_event_id uuid,
  p_title text,
  p_artist text,
  p_version_label text,
  p_sort_order integer
)
RETURNS public.tracks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_track public.tracks%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  INSERT INTO public.tracks (event_id, title, artist, version_label, sort_order, status)
  VALUES (
    p_event_id,
    btrim(p_title),
    btrim(p_artist),
    NULLIF(btrim(COALESCE(p_version_label, '')), ''),
    COALESCE(p_sort_order, 100),
    'draft'
  )
  RETURNING * INTO v_track;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (p_event_id, p_actor_user_id, 'track', v_track.id, 'create_draft', jsonb_build_object('title', v_track.title));

  RETURN v_track;
END;
$$;

-- 6. Atomic RPC: Update Track Metadata (never alters status or active_asset_id)
CREATE OR REPLACE FUNCTION public.rpc_update_track_metadata(
  p_actor_user_id uuid,
  p_track_id uuid,
  p_expected_revision integer,
  p_title text,
  p_artist text,
  p_version_label text,
  p_has_version_label boolean,
  p_sort_order integer
)
RETURNS public.tracks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_track public.tracks%ROWTYPE;
  v_updated public.tracks%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_track FROM public.tracks WHERE id = p_track_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: track not found';
  END IF;
  IF v_track.revision <> p_expected_revision THEN
    RAISE EXCEPTION 'REVISION_CONFLICT: track revision mismatch';
  END IF;

  UPDATE public.tracks
  SET title = COALESCE(NULLIF(btrim(p_title), ''), title),
      artist = COALESCE(NULLIF(btrim(p_artist), ''), artist),
      version_label = CASE WHEN p_has_version_label THEN NULLIF(btrim(COALESCE(p_version_label, '')), '') ELSE version_label END,
      sort_order = COALESCE(p_sort_order, sort_order),
      revision = revision + 1,
      updated_at = now()
  WHERE id = p_track_id
  RETURNING * INTO v_updated;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (v_track.event_id, p_actor_user_id, 'track', p_track_id, 'update_metadata', jsonb_build_object('revision', v_updated.revision));

  RETURN v_updated;
END;
$$;

-- 7. Atomic RPC: Create Upload Intent
CREATE OR REPLACE FUNCTION public.rpc_create_upload_intent(
  p_actor_user_id uuid,
  p_track_id uuid
)
RETURNS public.audio_assets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_track public.tracks%ROWTYPE;
  v_next_version integer;
  v_asset_id uuid := gen_random_uuid();
  v_path text;
  v_asset public.audio_assets%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_track FROM public.tracks WHERE id = p_track_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: track not found';
  END IF;

  SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_version
  FROM public.audio_assets
  WHERE track_id = p_track_id;

  v_path := 'tracks/' || p_track_id::text || '/' || v_asset_id::text || '.mp3';

  INSERT INTO public.audio_assets (
    id, track_id, version_number, object_path, status, created_by
  )
  VALUES (
    v_asset_id, p_track_id, v_next_version, v_path, 'awaiting_upload', p_actor_user_id
  )
  RETURNING * INTO v_asset;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (
    v_track.event_id,
    p_actor_user_id,
    'audio_asset',
    v_asset.id,
    'create_upload_intent',
    jsonb_build_object('track_id', p_track_id, 'version_number', v_next_version)
  );

  RETURN v_asset;
END;
$$;

-- 8. Atomic RPC: Acquire Asset Check Lease
CREATE OR REPLACE FUNCTION public.rpc_acquire_asset_check_lease(
  p_actor_user_id uuid,
  p_asset_id uuid,
  p_lease_seconds integer
)
RETURNS TABLE (
  lease_outcome text,
  attempt_id uuid,
  asset_row public.audio_assets
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_asset public.audio_assets%ROWTYPE;
  v_attempt uuid := gen_random_uuid();
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_asset FROM public.audio_assets WHERE id = p_asset_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: asset not found';
  END IF;

  -- Idempotent return when already validated/ready (preserves listen proof)
  IF v_asset.status IN ('awaiting_review', 'ready') THEN
    RETURN QUERY SELECT 'already_passed'::text, v_asset.check_attempt_id, v_asset;
    RETURN;
  END IF;

  IF v_asset.status = 'checking' AND v_asset.lease_until IS NOT NULL AND v_asset.lease_until > now() THEN
    RETURN QUERY SELECT 'in_progress'::text, v_asset.check_attempt_id, v_asset;
    RETURN;
  END IF;

  UPDATE public.audio_assets
  SET status = 'checking',
      check_attempt_id = v_attempt,
      lease_until = now() + make_interval(secs => GREATEST(10, p_lease_seconds)),
      error_reason = NULL,
      updated_at = now()
  WHERE id = p_asset_id
  RETURNING * INTO v_asset;

  RETURN QUERY SELECT 'acquired'::text, v_attempt, v_asset;
END;
$$;

-- 9. Atomic RPC: Finalize Asset Check (Stale attempt cannot overwrite newer attempt)
CREATE OR REPLACE FUNCTION public.rpc_finalize_asset_check(
  p_asset_id uuid,
  p_check_attempt_id uuid,
  p_passed boolean,
  p_byte_size integer,
  p_duration_seconds integer,
  p_content_hash text,
  p_error_reason text
)
RETURNS public.audio_assets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_asset public.audio_assets%ROWTYPE;
BEGIN
  SELECT * INTO v_asset FROM public.audio_assets WHERE id = p_asset_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: asset not found';
  END IF;

  IF v_asset.status IN ('awaiting_review', 'ready') THEN
    RETURN v_asset;
  END IF;

  IF v_asset.check_attempt_id IS DISTINCT FROM p_check_attempt_id THEN
    RAISE EXCEPTION 'ASSET_CHECK_IN_PROGRESS: stale check attempt';
  END IF;

  IF p_passed THEN
    UPDATE public.audio_assets
    SET status = 'awaiting_review',
        byte_size = p_byte_size,
        duration_seconds = p_duration_seconds,
        content_hash = p_content_hash,
        error_reason = NULL,
        lease_until = NULL,
        updated_at = now()
    WHERE id = p_asset_id
    RETURNING * INTO v_asset;
  ELSE
    UPDATE public.audio_assets
    SET status = 'error',
        byte_size = p_byte_size,
        duration_seconds = NULL,
        content_hash = p_content_hash,
        error_reason = COALESCE(p_error_reason, 'Tệp MP3 không hợp lệ.'),
        lease_until = NULL,
        updated_at = now()
    WHERE id = p_asset_id
    RETURNING * INTO v_asset;
  END IF;

  RETURN v_asset;
END;
$$;

-- 10. Atomic RPC: Confirm Asset Listen (Does NOT auto-activate on track)
CREATE OR REPLACE FUNCTION public.rpc_confirm_asset_listen(
  p_actor_user_id uuid,
  p_asset_id uuid,
  p_content_hash text
)
RETURNS public.audio_assets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_asset public.audio_assets%ROWTYPE;
  v_event_id uuid;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_asset FROM public.audio_assets WHERE id = p_asset_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: asset not found';
  END IF;

  IF v_asset.status NOT IN ('awaiting_review', 'ready') THEN
    RAISE EXCEPTION 'ASSET_NOT_READY: asset must pass technical validation first';
  END IF;

  IF v_asset.content_hash IS DISTINCT FROM p_content_hash THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: content hash mismatch';
  END IF;

  SELECT event_id INTO v_event_id FROM public.tracks WHERE id = v_asset.track_id;

  UPDATE public.audio_assets
  SET status = 'ready',
      listened_by = p_actor_user_id,
      listened_at = now(),
      listened_content_hash = p_content_hash,
      updated_at = now()
  WHERE id = p_asset_id
  RETURNING * INTO v_asset;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (
    v_event_id,
    p_actor_user_id,
    'audio_asset',
    p_asset_id,
    'confirm_listen',
    jsonb_build_object('track_id', v_asset.track_id, 'content_hash', p_content_hash)
  );

  RETURN v_asset;
END;
$$;

-- 11. Atomic RPC: Activate Track Asset
CREATE OR REPLACE FUNCTION public.rpc_activate_track_asset(
  p_actor_user_id uuid,
  p_track_id uuid,
  p_asset_id uuid,
  p_expected_revision integer
)
RETURNS public.tracks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_track public.tracks%ROWTYPE;
  v_asset public.audio_assets%ROWTYPE;
  v_updated public.tracks%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_track FROM public.tracks WHERE id = p_track_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: track not found';
  END IF;
  IF v_track.revision <> p_expected_revision THEN
    RAISE EXCEPTION 'REVISION_CONFLICT: track revision mismatch';
  END IF;

  SELECT * INTO v_asset FROM public.audio_assets WHERE id = p_asset_id;
  IF NOT FOUND OR v_asset.track_id <> p_track_id THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: asset does not belong to track';
  END IF;
  IF v_asset.status <> 'ready' OR v_asset.listened_content_hash IS DISTINCT FROM v_asset.content_hash THEN
    RAISE EXCEPTION 'ASSET_NOT_READY: asset is not ready with valid listen proof';
  END IF;

  UPDATE public.tracks
  SET active_asset_id = p_asset_id,
      revision = revision + 1,
      updated_at = now()
  WHERE id = p_track_id
  RETURNING * INTO v_updated;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (
    v_track.event_id,
    p_actor_user_id,
    'track',
    p_track_id,
    'activate_asset',
    jsonb_build_object('asset_id', p_asset_id, 'version_number', v_asset.version_number, 'revision', v_updated.revision)
  );

  RETURN v_updated;
END;
$$;

-- 12. Atomic RPC: Publish Track
CREATE OR REPLACE FUNCTION public.rpc_publish_track(
  p_actor_user_id uuid,
  p_track_id uuid,
  p_expected_revision integer
)
RETURNS public.tracks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_track public.tracks%ROWTYPE;
  v_updated public.tracks%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_track FROM public.tracks WHERE id = p_track_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: track not found';
  END IF;
  IF v_track.revision <> p_expected_revision THEN
    RAISE EXCEPTION 'REVISION_CONFLICT: track revision mismatch';
  END IF;

  UPDATE public.tracks
  SET status = 'published',
      published_at = COALESCE(published_at, now()),
      revision = revision + 1,
      updated_at = now()
  WHERE id = p_track_id
  RETURNING * INTO v_updated;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (v_track.event_id, p_actor_user_id, 'track', p_track_id, 'publish', jsonb_build_object('revision', v_updated.revision));

  RETURN v_updated;
END;
$$;

-- 13. Atomic RPC: Unpublish Track (clears cached playback links)
CREATE OR REPLACE FUNCTION public.rpc_unpublish_track(
  p_actor_user_id uuid,
  p_track_id uuid,
  p_expected_revision integer
)
RETURNS public.tracks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_track public.tracks%ROWTYPE;
  v_updated public.tracks%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_track FROM public.tracks WHERE id = p_track_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: track not found';
  END IF;
  IF v_track.revision <> p_expected_revision THEN
    RAISE EXCEPTION 'REVISION_CONFLICT: track revision mismatch';
  END IF;

  UPDATE public.tracks
  SET status = 'draft',
      revision = revision + 1,
      updated_at = now()
  WHERE id = p_track_id
  RETURNING * INTO v_updated;

  DELETE FROM public.playback_links WHERE track_id = p_track_id;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (v_track.event_id, p_actor_user_id, 'track', p_track_id, 'unpublish', jsonb_build_object('revision', v_updated.revision));

  RETURN v_updated;
END;
$$;

-- 14. Atomic RPC: Update Event Settings
CREATE OR REPLACE FUNCTION public.rpc_update_event_settings(
  p_actor_user_id uuid,
  p_event_id uuid,
  p_expected_revision integer,
  p_title text,
  p_intro_text text,
  p_accepting_requests boolean,
  p_playlist_enabled boolean
)
RETURNS public.event_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.event_settings%ROWTYPE;
  v_updated public.event_settings%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin(p_actor_user_id) THEN
    RAISE EXCEPTION 'FORBIDDEN: active admin required';
  END IF;

  SELECT * INTO v_event FROM public.event_settings WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: event not found';
  END IF;
  IF v_event.revision <> p_expected_revision THEN
    RAISE EXCEPTION 'REVISION_CONFLICT: event revision mismatch';
  END IF;

  UPDATE public.event_settings
  SET title = COALESCE(NULLIF(btrim(p_title), ''), title),
      intro_text = COALESCE(NULLIF(btrim(p_intro_text), ''), intro_text),
      accepting_requests = COALESCE(p_accepting_requests, accepting_requests),
      playlist_enabled = COALESCE(p_playlist_enabled, playlist_enabled),
      revision = revision + 1,
      updated_at = now()
  WHERE id = p_event_id
  RETURNING * INTO v_updated;

  IF NOT v_updated.playlist_enabled THEN
    DELETE FROM public.playback_links;
  END IF;

  INSERT INTO public.moderation_audit (event_id, actor_user_id, entity_type, entity_id, action, details)
  VALUES (
    p_event_id,
    p_actor_user_id,
    'event_settings',
    p_event_id,
    'update_event_settings',
    jsonb_build_object(
      'accepting_requests', v_updated.accepting_requests,
      'playlist_enabled', v_updated.playlist_enabled,
      'revision', v_updated.revision
    )
  );

  RETURN v_updated;
END;
$$;

-- Restrict RPC execution strictly to service_role
REVOKE ALL ON FUNCTION
  public.rpc_submit_song_request(uuid, uuid, text, text, text, text, text, uuid, text),
  public.rpc_decide_song_request(uuid, uuid, integer, text, uuid, text, text, text, text),
  public.rpc_create_track_draft(uuid, uuid, text, text, text, integer),
  public.rpc_update_track_metadata(uuid, uuid, integer, text, text, text, boolean, integer),
  public.rpc_create_upload_intent(uuid, uuid),
  public.rpc_acquire_asset_check_lease(uuid, uuid, integer),
  public.rpc_finalize_asset_check(uuid, uuid, boolean, integer, integer, text, text),
  public.rpc_confirm_asset_listen(uuid, uuid, text),
  public.rpc_activate_track_asset(uuid, uuid, uuid, integer),
  public.rpc_publish_track(uuid, uuid, integer),
  public.rpc_unpublish_track(uuid, uuid, integer),
  public.rpc_update_event_settings(uuid, uuid, integer, text, text, boolean, boolean)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.rpc_submit_song_request(uuid, uuid, text, text, text, text, text, uuid, text),
  public.rpc_decide_song_request(uuid, uuid, integer, text, uuid, text, text, text, text),
  public.rpc_create_track_draft(uuid, uuid, text, text, text, integer),
  public.rpc_update_track_metadata(uuid, uuid, integer, text, text, text, boolean, integer),
  public.rpc_create_upload_intent(uuid, uuid),
  public.rpc_acquire_asset_check_lease(uuid, uuid, integer),
  public.rpc_finalize_asset_check(uuid, uuid, boolean, integer, integer, text, text),
  public.rpc_confirm_asset_listen(uuid, uuid, text),
  public.rpc_activate_track_asset(uuid, uuid, uuid, integer),
  public.rpc_publish_track(uuid, uuid, integer),
  public.rpc_unpublish_track(uuid, uuid, integer),
  public.rpc_update_event_settings(uuid, uuid, integer, text, text, boolean, boolean)
TO service_role;
