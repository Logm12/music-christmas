import crypto from "crypto";
import { AUDIO_LIMITS } from "@/shared/contracts";

export interface Mp3ValidationResult {
  valid: true;
  byteSize: number;
  durationSeconds: number;
  contentHash: string;
  frameCount: number;
}

export interface Mp3ValidationFailure {
  valid: false;
  byteSize: number;
  contentHash: string;
  reason: string;
}

const MPEG1_LAYER3_BITRATES = [
  0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0,
];
const MPEG2_LAYER3_BITRATES = [
  0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0,
];

const SAMPLE_RATES: Record<number, number[]> = {
  3: [44100, 48000, 32000], // MPEG-1
  2: [22050, 24000, 16000], // MPEG-2
  0: [11025, 12000, 8000], // MPEG-2.5
};

function skipId3v2(buf: Uint8Array): number {
  if (
    buf.length >= 10 &&
    buf[0] === 0x49 &&
    buf[1] === 0x44 &&
    buf[2] === 0x33
  ) {
    const hasFooter = (buf[5] & 0x10) !== 0;
    const size =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    return Math.min(buf.length, 10 + size + (hasFooter ? 10 : 0));
  }
  return 0;
}

function parseFrameHeader(buf: Uint8Array, offset: number): {
  frameLength: number;
  durationSec: number;
} | null {
  if (offset + 4 > buf.length) return null;

  const b0 = buf[offset];
  const b1 = buf[offset + 1];
  const b2 = buf[offset + 2];

  if (b0 !== 0xff || (b1 & 0xe0) !== 0xe0) return null;

  const versionBits = (b1 >> 3) & 0x03;
  const layerBits = (b1 >> 1) & 0x03;
  if (versionBits === 1 || layerBits !== 1) return null; // Must be valid MPEG + Layer III

  const bitrateIdx = (b2 >> 4) & 0x0f;
  const sampleRateIdx = (b2 >> 2) & 0x03;
  const padding = (b2 >> 1) & 0x01;

  if (bitrateIdx === 0 || bitrateIdx === 15 || sampleRateIdx === 3) {
    return null;
  }

  const bitrateKbps =
    versionBits === 3
      ? MPEG1_LAYER3_BITRATES[bitrateIdx]
      : MPEG2_LAYER3_BITRATES[bitrateIdx];
  const sampleRate = SAMPLE_RATES[versionBits]?.[sampleRateIdx];

  if (!bitrateKbps || !sampleRate) return null;

  const samplesPerFrame = versionBits === 3 ? 1152 : 576;
  const multiplier = versionBits === 3 ? 144 : 72;
  const frameLength = Math.floor((multiplier * bitrateKbps * 1000) / sampleRate) + padding;

  if (frameLength < 4 || offset + frameLength > buf.length) return null;

  return {
    frameLength,
    durationSec: samplesPerFrame / sampleRate,
  };
}

export function validateMp3Buffer(
  input: Uint8Array,
): Mp3ValidationResult | Mp3ValidationFailure {
  const byteSize = input.byteLength;
  const contentHash = crypto.createHash("sha256").update(input).digest("hex");

  if (byteSize === 0) {
    return {
      valid: false,
      byteSize,
      contentHash,
      reason: "Tệp âm thanh rỗng (0 byte).",
    };
  }

  if (byteSize > AUDIO_LIMITS.MAX_BYTES) {
    return {
      valid: false,
      byteSize,
      contentHash,
      reason: "Tệp vượt quá giới hạn tối đa 20 MiB.",
    };
  }

  let endLimit = byteSize;
  if (
    byteSize >= 128 &&
    input[byteSize - 128] === 0x54 &&
    input[byteSize - 127] === 0x41 &&
    input[byteSize - 126] === 0x47
  ) {
    endLimit -= 128; // Ignore ID3v1 tag at end
  }

  const startOffset = skipId3v2(input);
  let cursor = startOffset;
  let foundFirstFrame = false;

  // Allow small leading junk/padding up to 4 KiB before first sync frame
  const searchLimit = Math.min(endLimit, startOffset + 4096);
  while (cursor + 4 <= searchLimit) {
    const first = parseFrameHeader(input, cursor);
    if (first) {
      const nextFrame = parseFrameHeader(input, cursor + first.frameLength);
      if (nextFrame) {
        foundFirstFrame = true;
        break;
      }
    }
    cursor += 1;
  }

  if (!foundFirstFrame) {
    return {
      valid: false,
      byteSize,
      contentHash,
      reason: "Tệp không phải định dạng MP3 (MPEG Layer III) hợp lệ.",
    };
  }

  let frameCount = 0;
  let totalDuration = 0;

  while (cursor + 4 <= endLimit) {
    const parsed = parseFrameHeader(input, cursor);
    if (!parsed) {
      break;
    }
    frameCount += 1;
    totalDuration += parsed.durationSec;
    cursor += parsed.frameLength;
  }

  const durationSeconds = Math.max(1, Math.round(totalDuration));

  if (frameCount < 3 || totalDuration <= 0) {
    return {
      valid: false,
      byteSize,
      contentHash,
      reason: "Tệp MP3 quá ngắn hoặc bị hỏng cấu trúc khung âm thanh.",
    };
  }

  if (durationSeconds > AUDIO_LIMITS.MAX_DURATION_SECONDS) {
    return {
      valid: false,
      byteSize,
      contentHash,
      reason: `Thời lượng ${durationSeconds} giây vượt quá giới hạn tối đa 900 giây (15 phút).`,
    };
  }

  return {
    valid: true,
    byteSize,
    durationSeconds,
    contentHash,
    frameCount,
  };
}
