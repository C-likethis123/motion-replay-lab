import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SyncControlMessage, SyncVideoRecord, SyncVideoRequest } from "./types";

const mocks = vi.hoisted(() => ({
  getVideo: vi.fn(),
  getThumbnail: vi.fn(),
  prepareVideoForSync: vi.fn(),
}));

vi.mock("../db", () => ({
  db: {
    videos: { get: mocks.getVideo },
    thumbnailBlobs: { get: mocks.getThumbnail },
  },
}));

vi.mock("./manifest", () => ({
  prepareVideoForSync: mocks.prepareVideoForSync,
}));

vi.mock("./storage", () => ({
  requestStorageReadiness: vi.fn(),
  sha256Blob: vi.fn(),
}));

import { SyncTransferEngine } from "./transfer";

function record(id: string): SyncVideoRecord {
  return {
    id,
    title: id,
    bpm: null,
    countSeconds: null,
    firstBeatTimestamp: null,
    firstEightCountTimestamp: null,
    bpmSource: "unavailable",
    sections: [],
    labels: [],
    mirrored: false,
    dancerFacingChanges: [],
    media: {
      fileName: `${id}.mp4`,
      mimeType: "video/mp4",
      byteLength: 10,
      sha256: "same-media",
    },
    revision: { counter: 2, deviceId: "sender" },
    updatedAt: 2,
  };
}

function request(videoId: string): SyncVideoRequest {
  return {
    videoId,
    mediaHash: "same-media",
    thumbnailHash: null,
  };
}

class FakeConnection {
  sent: SyncControlMessage[] = [];
  private listener: ((message: SyncControlMessage) => void) | null = null;

  onControlMessage(listener: (message: SyncControlMessage) => void) {
    this.listener = listener;
    return () => {
      this.listener = null;
    };
  }

  onBinaryMessage() {
    return () => undefined;
  }

  sendControl(message: SyncControlMessage) {
    this.sent.push(message);
  }

  emit(message: SyncControlMessage) {
    this.listener?.(message);
  }
}

function createEngine(connection: FakeConnection) {
  return new SyncTransferEngine(connection as never, {
    onProgress: vi.fn(),
    onComplete: vi.fn(),
    onError: vi.fn(),
  });
}

async function waitForMessage(connection: FakeConnection, type: SyncControlMessage["type"], videoId: string) {
  await vi.waitFor(() => {
    expect(connection.sent).toContainEqual(expect.objectContaining({ type, videoId }));
  });
}

function acknowledgeRecord(connection: FakeConnection, videoId: string) {
  connection.emit({
    type: "record-applied",
    protocolVersion: 3,
    videoId,
  });
}

describe("SyncTransferEngine sending", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getVideo.mockImplementation(async (id: string) => record(id));
    mocks.getThumbnail.mockResolvedValue(undefined);
    mocks.prepareVideoForSync.mockImplementation(async (video: SyncVideoRecord) => video);
  });

  it("sends metadata record when media hashes already match", async () => {
    const connection = new FakeConnection();
    const engine = createEngine(connection);
    const sending = engine.sendVideos([request("video-1")]);

    await waitForMessage(connection, "record-complete", "video-1");
    acknowledgeRecord(connection, "video-1");
    await sending;

    expect(connection.sent.map((message) => message.type)).toEqual(["record", "record-complete"]);
  });

  it("deduplicates repeated requests for queued video", async () => {
    const connection = new FakeConnection();
    const engine = createEngine(connection);
    const first = engine.sendVideos([request("video-1")]);
    const duplicate = engine.sendVideos([request("video-1")]);

    await waitForMessage(connection, "record-complete", "video-1");
    acknowledgeRecord(connection, "video-1");
    await Promise.all([first, duplicate]);

    expect(connection.sent.filter((message) => message.type === "record")).toHaveLength(1);
  });

  it("serializes separate request batches", async () => {
    const connection = new FakeConnection();
    const engine = createEngine(connection);
    const first = engine.sendVideos([request("video-1")]);
    const second = engine.sendVideos([request("video-2")]);

    await waitForMessage(connection, "record-complete", "video-1");
    expect(connection.sent).not.toContainEqual(expect.objectContaining({ type: "record", record: { id: "video-2" } }));
    acknowledgeRecord(connection, "video-1");

    await waitForMessage(connection, "record-complete", "video-2");
    acknowledgeRecord(connection, "video-2");
    await Promise.all([first, second]);

    expect(connection.sent.filter((message) => message.type === "record")).toHaveLength(2);
  });
});
