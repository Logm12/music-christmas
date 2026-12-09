import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { createSignedBrowserToken, verifySignedBrowserToken } from "@/lib/auth/browser-token";
import { assertSameOrigin } from "@/lib/auth/origin-guard";
import { MissingConfigError, getPublicSupabaseEnv, getServerSupabaseEnv } from "@/lib/supabase/env";

describe("Auth, Token & Config Security (TIP-003)", () => {
  it("creates and verifies HMAC-signed browser tokens and rejects tampered tokens", () => {
    const secret = "test-secret-key-at-least-32-characters-long";
    const created = createSignedBrowserToken(secret);

    const verified = verifySignedBrowserToken(created.cookieValue, secret);
    expect(verified.valid).toBe(true);
    if (verified.valid) {
      expect(verified.tokenHash).toBe(created.tokenHash);
    }

    const tampered = verifySignedBrowserToken(`${created.cookieValue}x`, secret);
    expect(tampered.valid).toBe(false);

    const wrongSecret = verifySignedBrowserToken(created.cookieValue, "wrong-secret");
    expect(wrongSecret.valid).toBe(false);
  });

  it("blocks cross-origin mutations in assertSameOrigin", () => {
    const sameOriginReq = new NextRequest("http://localhost:3000/api/admin/event", {
      method: "PATCH",
      headers: {
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
    });
    expect(() => assertSameOrigin(sameOriginReq)).not.toThrow();

    const crossOriginReq = new NextRequest("http://localhost:3000/api/admin/event", {
      method: "PATCH",
      headers: {
        origin: "https://evil.example",
        host: "localhost:3000",
      },
    });
    expect(() => assertSameOrigin(crossOriginReq)).toThrow();
  });

  it("throws MissingConfigError instead of returning fake fallback credentials", () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const prevService = process.env.SUPABASE_SERVICE_ROLE_KEY;

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    try {
      expect(() => getPublicSupabaseEnv()).toThrow(MissingConfigError);
      expect(() => getServerSupabaseEnv()).toThrow(MissingConfigError);
    } finally {
      if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
      if (prevAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
      if (prevService !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevService;
    }
  });
});
