# SHARED CONTRACTS — Secret Playlist

**Status:** Frozen in TIP-002  
**Single Source of Truth:** `src/shared/contracts/*`

## 1. Wire Naming & Formatting
- JSON field names use `snake_case` consistently across DB RPCs, Route Handlers, and Client DTOs.
- Optimistic concurrency uses `expected_revision` (integer) on all admin mutations.
- Audio lifecycle keys: `asset_id`, `check_attempt_id`, `lease_until`, `expires_at`, `duration_seconds`, `content_hash`.
- Timestamps are ISO-8601 UTC on the wire; formatted to `Asia/Ho_Chi_Minh` in UI display.

## 2. Atomic RPC Signatures (Postgres `SECURITY DEFINER`, `service_role` only)
1. `rpc_submit_song_request(p_event_id, p_idempotency_key, p_payload_hash, p_title, p_artist, p_reference_url, p_nickname, p_suggested_track_id, p_browser_token_hash)`
   - Checks format/idempotency `(event_id, idempotency_key)` **BEFORE** `accepting_requests`, `suggested_track_id` published check, and rate limit.
   - Same key + same hash -> returns `{ outcome: 'replayed', request_id, received_at }`.
   - Same key + different hash -> returns `{ outcome: 'conflict' }` (HTTP 409).
   - Closed form -> `{ outcome: 'submissions_closed' }` (HTTP 409).
   - Rate limit exceeded (`>= 5` new requests in 600s for `p_browser_token_hash`) -> `{ outcome: 'rate_limited', retry_after_seconds }` (HTTP 429).
   - Otherwise atomically increments `rate_limit_windows` + inserts `song_requests` -> `{ outcome: 'created', request_id, received_at }` (HTTP 201).
2. `rpc_decide_song_request(p_actor_user_id, p_request_id, p_expected_revision, p_action, p_target_track_id, p_draft_title, p_draft_artist, p_draft_version_label, p_internal_note)`
   - Verifies `admin_members.active = true` for `p_actor_user_id`.
   - Locks `song_requests` row `FOR UPDATE`, verifies `revision = p_expected_revision` (else `REVISION_CONFLICT` 409).
   - `accept_new_draft` creates `tracks` draft and sets `status = 'accepted'`, `track_id`.
   - `accept_existing` verifies target track exists and sets `status = 'accepted'`, `track_id`.
   - `reject` sets `status = 'rejected'`, `track_id = NULL`.
   - Increments `revision`, writes `moderation_audit` in the same transaction.
3. `rpc_create_track_draft(p_actor_user_id, p_event_id, p_title, p_artist, p_version_label, p_sort_order)`
4. `rpc_update_track_metadata(p_actor_user_id, p_track_id, p_expected_revision, p_title, p_artist, p_version_label, p_sort_order)`
   - Updates metadata/order only; never touches `status`, `active_asset_id`, or `selection_count`.
5. `rpc_create_upload_intent(p_actor_user_id, p_track_id)`
   - Allocates new `asset_id`, increments per-track `version_number`, sets immutable `object_path = tracks/{track_id}/{asset_id}.mp3`, status `awaiting_upload`.
6. `rpc_acquire_asset_check_lease(p_actor_user_id, p_asset_id, p_lease_seconds)`
   - Returns current status if already `awaiting_review` or `ready` (idempotent, preserves listen evidence).
   - If `checking` and `lease_until > now()`, returns `in_progress` with `lease_until` (HTTP 409).
   - Otherwise sets `status = 'checking'`, new `check_attempt_id`, `lease_until = now() + interval`.
7. `rpc_finalize_asset_check(p_asset_id, p_check_attempt_id, p_passed, p_byte_size, p_duration_seconds, p_content_hash, p_error_reason)`
   - Only updates if `check_attempt_id = p_check_attempt_id` (stale attempt cannot overwrite newer attempt).
   - If `p_passed`, sets `status = 'awaiting_review'`; else `status = 'error'`.
8. `rpc_confirm_asset_listen(p_actor_user_id, p_asset_id, p_content_hash)`
   - Verifies asset is `awaiting_review` or `ready` and `content_hash = p_content_hash`.
   - Sets `listened_by`, `listened_at`, `listened_content_hash`, transitions `status = 'ready'`, writes `moderation_audit`. Does NOT auto-activate on track.
9. `rpc_activate_track_asset(p_actor_user_id, p_track_id, p_asset_id, p_expected_revision)`
   - Verifies track `revision = p_expected_revision`, asset belongs to `p_track_id`, `status = 'ready'`, and `listened_content_hash = content_hash`.
   - Updates `active_asset_id`, increments `revision`, writes `moderation_audit`.
10. `rpc_publish_track(p_actor_user_id, p_track_id, p_expected_revision)`
    - Verifies `active_asset_id` belongs to track, is `ready`, and has valid listen proof.
    - Sets `status = 'published'`, `published_at = coalesce(published_at, now())`, increments `revision`, writes `moderation_audit`.
11. `rpc_unpublish_track(p_actor_user_id, p_track_id, p_expected_revision)`
    - Sets `status = 'draft'`, deletes cached `playback_links` for track's assets, increments `revision`, writes `moderation_audit`.
12. `rpc_update_event_settings(p_actor_user_id, p_event_id, p_expected_revision, p_title, p_intro_text, p_accepting_requests, p_playlist_enabled)`
    - Updates settings, increments `revision`, clears `playback_links` if `playlist_enabled = false`, writes `moderation_audit`.
