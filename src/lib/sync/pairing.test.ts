import { describe, expect, it } from "vitest";
import { binaryChunkPayloadSize } from "./pairing";

describe("binaryChunkPayloadSize", () => {
  it("reserves chunk header bytes below negotiated WebRTC limit", () => {
    expect(binaryChunkPayloadSize(256 * 1024)).toBe((64 * 1024) - 4);
    expect(binaryChunkPayloadSize(65_535)).toBe(65_531);
  });

  it("uses conservative limit when browser does not expose negotiation", () => {
    expect(binaryChunkPayloadSize()).toBe((16 * 1024) - 4);
  });
});
