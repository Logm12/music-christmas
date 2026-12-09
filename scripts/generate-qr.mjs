/**
 * Generates QR code PNG & SVG for an explicit target URL.
 * Usage:
 *   TARGET_URL="https://secretplaylist.example" ENV_LABEL="production" node scripts/generate-qr.mjs
 */
import fs from "fs/promises";
import path from "path";
import QRCode from "qrcode";

const targetUrl = process.env.TARGET_URL?.trim();
const envLabel = process.env.ENV_LABEL?.trim() || "staging";

if (!targetUrl) {
  console.error("Missing TARGET_URL. Refusing to generate an unverified QR code.");
  process.exit(1);
}

const outDir = path.resolve("docs/verification/qr");
await fs.mkdir(outDir, { recursive: true });

const svgPath = path.join(outDir, `qr-${envLabel}.svg`);
const pngPath = path.join(outDir, `qr-${envLabel}.png`);

await QRCode.toFile(svgPath, targetUrl, {
  type: "svg",
  margin: 2,
  color: { dark: "#123B30", light: "#FFFAF0" },
});
await QRCode.toFile(pngPath, targetUrl, {
  width: 600,
  margin: 2,
  color: { dark: "#123B30", light: "#FFFAF0" },
});

console.log(`Generated QR (${envLabel}): ${svgPath}, ${pngPath}`);
