/**
 * Local-only seed script for development/testing.
 * Strictly refuses to run in production or without explicit ALLOW_LOCAL_SEED=true.
 */
import { createClient } from "@supabase/supabase-js";

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.ALLOW_LOCAL_SEED !== "true") {
    throw new Error(
      "Refusing to run seed.local.ts outside local/test (set ALLOW_LOCAL_SEED=true).",
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await supabase
    .from("event_settings")
    .upsert(
      {
        id: "00000000-0000-4000-8000-000000000001",
        title: "Secret Playlist — 29.12.2026",
        event_date_label: "29.12.26",
        accepting_requests: true,
        playlist_enabled: true,
      },
      { onConflict: "id" },
    );

  if (error) throw error;
  console.log("Local event_settings verified.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
