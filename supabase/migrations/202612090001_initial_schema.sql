-- ============================================================================
-- Secret Playlist — Initial Schema (TIP-003)
-- Event: 29.12.2026 (Asia/Ho_Chi_Minh)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Enums
DO $$ BEGIN
  CREATE TYPE public.request_status AS ENUM ('pending', 'accepted', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.track_status AS ENUM ('draft', 'published');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.audio_asset_status AS ENUM (
    'awaiting_upload',
    'checking',
    'awaiting_review',
    'ready',
    'error'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. Singleton Event Settings
CREATE TABLE IF NOT EXISTS public.event_settings (
  id uuid PRIMARY KEY DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,
  singleton_guard boolean NOT NULL DEFAULT true UNIQUE CHECK (singleton_guard = true),
  title text NOT NULL DEFAULT 'Secret Playlist — 29.12.2026',
  event_date_label text NOT NULL DEFAULT '29.12.26',
  intro_text text NOT NULL DEFAULT 'Mỗi bài hát là một lựa chọn được gửi đến từ khán giả cho đêm nhạc 29.12.2026.',
  accepting_requests boolean NOT NULL DEFAULT true,
  playlist_enabled boolean NOT NULL DEFAULT true,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.event_settings (id)
VALUES ('00000000-0000-4000-8000-000000000001'::uuid)
ON CONFLICT (id) DO NOTHING;

-- 3. Admin Members (Pre-provisioned BTC accounts; NO public signup)
CREATE TABLE IF NOT EXISTS public.admin_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Tracks
CREATE TABLE IF NOT EXISTS public.tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.event_settings(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  artist text NOT NULL CHECK (char_length(btrim(artist)) BETWEEN 1 AND 120),
  version_label text CHECK (version_label IS NULL OR char_length(btrim(version_label)) <= 80),
  status public.track_status NOT NULL DEFAULT 'draft',
  active_asset_id uuid NULL,
  sort_order integer NOT NULL DEFAULT 100 CHECK (sort_order >= 0),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  published_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Audio Assets (Immutable object_path per asset_id)
CREATE TABLE IF NOT EXISTS public.audio_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id uuid NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  version_number integer NOT NULL CHECK (version_number >= 1),
  object_path text NOT NULL UNIQUE CHECK (
    object_path ~ ('^tracks/' || track_id::text || '/' || id::text || '\.mp3$')
  ),
  status public.audio_asset_status NOT NULL DEFAULT 'awaiting_upload',
  byte_size integer NULL CHECK (byte_size IS NULL OR (byte_size > 0 AND byte_size <= 20971520)),
  duration_seconds integer NULL CHECK (duration_seconds IS NULL OR (duration_seconds > 0 AND duration_seconds <= 900)),
  content_hash text NULL CHECK (content_hash IS NULL OR content_hash ~ '^[0-9a-f]{64}$'),
  check_attempt_id uuid NULL,
  lease_until timestamptz NULL,
  error_reason text NULL,
  listened_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  listened_at timestamptz NULL,
  listened_content_hash text NULL,
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (track_id, version_number),
  UNIQUE (id, track_id)
);

-- Composite FK ensures tracks.active_asset_id ALWAYS belongs to the same track
ALTER TABLE public.tracks
  DROP CONSTRAINT IF EXISTS fk_tracks_active_asset_same_track;

ALTER TABLE public.tracks
  ADD CONSTRAINT fk_tracks_active_asset_same_track
  FOREIGN KEY (active_asset_id, id)
  REFERENCES public.audio_assets(id, track_id)
  DEFERRABLE INITIALLY DEFERRED;

-- DB-level guard: published track MUST have an active asset that is ready with matching listen proof
CREATE OR REPLACE FUNCTION public.enforce_published_track_has_ready_asset()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_asset public.audio_assets%ROWTYPE;
BEGIN
  IF NEW.status = 'published' THEN
    IF NEW.active_asset_id IS NULL THEN
      RAISE EXCEPTION 'TRACK_NOT_PUBLISHABLE: active_asset_id is required';
    END IF;

    SELECT * INTO v_asset
    FROM public.audio_assets
    WHERE id = NEW.active_asset_id AND track_id = NEW.id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'TRACK_NOT_PUBLISHABLE: active asset does not belong to track';
    END IF;

    IF v_asset.status <> 'ready' THEN
      RAISE EXCEPTION 'TRACK_NOT_PUBLISHABLE: active asset status must be ready';
    END IF;

    IF v_asset.listened_by IS NULL
       OR v_asset.listened_at IS NULL
       OR v_asset.content_hash IS NULL
       OR v_asset.listened_content_hash IS DISTINCT FROM v_asset.content_hash THEN
      RAISE EXCEPTION 'TRACK_NOT_PUBLISHABLE: valid listen confirmation missing';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_published_track_has_ready_asset ON public.tracks;
CREATE TRIGGER trg_enforce_published_track_has_ready_asset
BEFORE INSERT OR UPDATE ON public.tracks
FOR EACH ROW
EXECUTE FUNCTION public.enforce_published_track_has_ready_asset();

-- 6. Song Requests
CREATE TABLE IF NOT EXISTS public.song_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.event_settings(id) ON DELETE RESTRICT,
  idempotency_key uuid NOT NULL,
  payload_hash text NOT NULL CHECK (payload_hash ~ '^[0-9a-f]{64}$'),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  artist text NOT NULL CHECK (char_length(btrim(artist)) BETWEEN 1 AND 120),
  reference_url text NULL CHECK (reference_url IS NULL OR char_length(reference_url) <= 1000),
  nickname text NULL CHECK (nickname IS NULL OR char_length(nickname) <= 40),
  internal_note text NULL CHECK (internal_note IS NULL OR char_length(internal_note) <= 500),
  suggested_track_id uuid NULL REFERENCES public.tracks(id) ON DELETE SET NULL,
  track_id uuid NULL REFERENCES public.tracks(id) ON DELETE SET NULL,
  status public.request_status NOT NULL DEFAULT 'pending',
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  decided_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, idempotency_key),
  CONSTRAINT chk_accepted_request_has_track CHECK (status <> 'accepted' OR track_id IS NOT NULL)
);

-- 7. Moderation Audit (Written atomically in same transaction)
CREATE TABLE IF NOT EXISTS public.moderation_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.event_settings(id) ON DELETE RESTRICT,
  actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Rate Limit Windows (Atomic per-browser soft quota)
CREATE TABLE IF NOT EXISTS public.rate_limit_windows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.event_settings(id) ON DELETE RESTRICT,
  browser_token_hash text NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, browser_token_hash, window_start)
);

-- 9. Private Playback Links Cache
CREATE TABLE IF NOT EXISTS public.playback_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id uuid NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES public.audio_assets(id) ON DELETE CASCADE,
  asset_version integer NOT NULL,
  signed_url text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (asset_id, asset_version)
);

-- 10. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_song_requests_event_status_track
  ON public.song_requests (event_id, status, track_id);

CREATE INDEX IF NOT EXISTS idx_song_requests_event_status_created
  ON public.song_requests (event_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tracks_published_order
  ON public.tracks (event_id, sort_order ASC, published_at ASC, id ASC)
  WHERE status = 'published';

CREATE INDEX IF NOT EXISTS idx_audio_assets_track_created
  ON public.audio_assets (track_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_rate_limit_windows_lookup
  ON public.rate_limit_windows (event_id, browser_token_hash, window_start DESC);

CREATE INDEX IF NOT EXISTS idx_playback_links_expires
  ON public.playback_links (expires_at);
