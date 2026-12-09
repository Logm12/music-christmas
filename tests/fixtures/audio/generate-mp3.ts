/**
 * Generates valid MPEG-1 Layer III (128 kbps, 44.1 kHz) binary buffers for unit & E2E tests.
 * Each frame is 417 bytes (~26.122 ms), producing real playable MP3 frames.
 */
export function generateValidMp3Buffer(durationSeconds = 2): Uint8Array {
  const frameSize = 417; // 144 * 128000 / 44100 = 417 bytes (padding=0)
  const framesPerSecond = 44100 / 1152; // ~38.28125 fps
  const totalFrames = Math.max(4, Math.round(durationSeconds * framesPerSecond));
  const buffer = new Uint8Array(totalFrames * frameSize);

  for (let i = 0; i < totalFrames; i++) {
    const offset = i * frameSize;
    // MPEG-1 (11), Layer III (01), No CRC (1) => 0xFF 0xFB
    // 128 kbps (1001), 44100 Hz (00), No padding (0), Private (0) => 0x90
    // Joint stereo (01), Mode ext (00), Copyright (0), Original (1), Emphasis (00) => 0x64
    buffer[offset] = 0xff;
    buffer[offset + 1] = 0xfb;
    buffer[offset + 2] = 0x90;
    buffer[offset + 3] = 0x64;
    // Remaining 413 bytes stay zeroed (valid silent MPEG Layer III frame payload)
  }

  return buffer;
}
