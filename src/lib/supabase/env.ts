export const DEFAULT_EVENT_ID = "00000000-0000-4000-8000-000000000001";

export class MissingConfigError extends Error {
  readonly missingKeys: string[];

  constructor(missingKeys: string[]) {
    super(`Thiếu cấu hình môi trường: ${missingKeys.join(", ")}`);
    this.name = "MissingConfigError";
    this.missingKeys = missingKeys;
  }
}

export function getPublicSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  const missing: string[] = [];
  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!anonKey) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  if (missing.length > 0) {
    throw new MissingConfigError(missing);
  }

  return { url: url!, anonKey: anonKey! };
}

export function getServerSupabaseEnv(): {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
  audioBucket: string;
  browserTokenSecret: string;
} {
  const { url, anonKey } = getPublicSupabaseEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const browserTokenSecret = process.env.BROWSER_TOKEN_SECRET?.trim();
  const audioBucket = process.env.SUPABASE_AUDIO_BUCKET?.trim() || "secret-playlist-audio";

  const missing: string[] = [];
  if (!serviceRoleKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!browserTokenSecret) missing.push("BROWSER_TOKEN_SECRET");

  if (missing.length > 0) {
    throw new MissingConfigError(missing);
  }

  return {
    url,
    anonKey,
    serviceRoleKey: serviceRoleKey!,
    audioBucket,
    browserTokenSecret: browserTokenSecret!,
  };
}
