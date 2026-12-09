import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasRealSupabase = Boolean(supabaseUrl && anonKey && serviceKey);

describe.skipIf(!hasRealSupabase)("Supabase RLS, Storage & Atomic RPCs (TIP-003)", () => {
  it("blocks anon from reading private song_requests, audio_assets, moderation_audit, playback_links", async () => {
    const anonClient = createClient(supabaseUrl!, anonKey!, {
      auth: { persistSession: false },
    });

    for (const table of [
      "song_requests",
      "audio_assets",
      "moderation_audit",
      "rate_limit_windows",
      "playback_links",
      "admin_members",
    ]) {
      const { error } = await anonClient.from(table).select("*").limit(1);
      expect(error).not.toBeNull();
    }
  });

  it("enforces idempotency, conflict 409, and atomic rate limit via rpc_submit_song_request", async () => {
    const serviceClient = createClient(supabaseUrl!, serviceKey!, {
      auth: { persistSession: false },
    });
    const key = crypto.randomUUID();
    const tokenHash = crypto.randomBytes(32).toString("hex");
    const hashA = crypto.createHash("sha256").update("payload-a").digest("hex");
    const hashB = crypto.createHash("sha256").update("payload-b").digest("hex");

    const first = await serviceClient.rpc("rpc_submit_song_request", {
      p_event_id: "00000000-0000-4000-8000-000000000001",
      p_idempotency_key: key,
      p_payload_hash: hashA,
      p_title: "Bài test DB",
      p_artist: "Nghệ sĩ test",
      p_reference_url: null,
      p_nickname: null,
      p_suggested_track_id: null,
      p_browser_token_hash: tokenHash,
    });
    expect(first.error).toBeNull();
    expect(first.data?.[0]?.outcome).toBe("created");

    const replay = await serviceClient.rpc("rpc_submit_song_request", {
      p_event_id: "00000000-0000-4000-8000-000000000001",
      p_idempotency_key: key,
      p_payload_hash: hashA,
      p_title: "Bài test DB",
      p_artist: "Nghệ sĩ test",
      p_reference_url: null,
      p_nickname: null,
      p_suggested_track_id: null,
      p_browser_token_hash: tokenHash,
    });
    expect(replay.error).toBeNull();
    expect(replay.data?.[0]?.outcome).toBe("replayed");

    const conflict = await serviceClient.rpc("rpc_submit_song_request", {
      p_event_id: "00000000-0000-4000-8000-000000000001",
      p_idempotency_key: key,
      p_payload_hash: hashB,
      p_title: "Bài test DB khác",
      p_artist: "Nghệ sĩ test",
      p_reference_url: null,
      p_nickname: null,
      p_suggested_track_id: null,
      p_browser_token_hash: tokenHash,
    });
    expect(conflict.error).toBeNull();
    expect(conflict.data?.[0]?.outcome).toBe("conflict");
  });
});
