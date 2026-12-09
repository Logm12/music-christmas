import crypto from "crypto";

function signTokenId(tokenId: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(tokenId).digest("hex");
}

export function createSignedBrowserToken(secret: string): {
  cookieValue: string;
  tokenHash: string;
} {
  const tokenId = crypto.randomUUID();
  const signature = signTokenId(tokenId, secret);
  return {
    cookieValue: `${tokenId}.${signature}`,
    tokenHash: hashBrowserToken(tokenId, secret),
  };
}

export function verifySignedBrowserToken(
  cookieValue: string | undefined,
  secret: string,
): { valid: true; tokenHash: string } | { valid: false } {
  if (!cookieValue) return { valid: false };
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return { valid: false };

  const [tokenId, signature] = parts;
  if (!tokenId || !signature || !/^[0-9a-f]{64}$/i.test(signature)) {
    return { valid: false };
  }

  const expected = signTokenId(tokenId, secret);
  const actualBuf = Buffer.from(signature, "hex");
  const expectedBuf = Buffer.from(expected, "hex");
  if (actualBuf.length !== expectedBuf.length) return { valid: false };

  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return { valid: false };
  }

  return {
    valid: true,
    tokenHash: hashBrowserToken(tokenId, secret),
  };
}

export function hashBrowserToken(tokenId: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(`rate:${tokenId}`).digest("hex");
}
