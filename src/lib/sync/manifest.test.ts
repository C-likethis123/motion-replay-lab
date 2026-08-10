import { describe, expect, it } from "vitest";
import { compareSyncManifests, createPullSyncKey, createSyncVideoRequest } from "./manifest";
import type { SyncManifestEntry } from "./types";

function entry(overrides: Partial<SyncManifestEntry> = {}): SyncManifestEntry {
  return {
    id: "video-1",
    title: "Practice",
    revision: { counter: 1, deviceId: "device-a" },
    updatedAt: 1,
    mediaHash: "same-video",
    thumbnailHash: "same-thumbnail",
    metadataHash: "metadata-a",
    ...overrides,
  };
}

describe("sync manifest", () => {
  it("marks metadata-only edits without marking video media changed", () => {
    const local = entry();
    const remote = entry({
      revision: { counter: 2, deviceId: "device-b" },
      metadataHash: "metadata-b",
    });

    expect(compareSyncManifests([local], [remote])).toEqual([
      {
        id: "video-1",
        title: "Practice",
        kind: "changed",
        direction: "pull",
        mediaChanged: false,
      },
    ]);
  });

  it("includes destination hashes so sender can skip unchanged blobs", () => {
    expect(createSyncVideoRequest("video-1", [entry()])).toEqual({
      videoId: "video-1",
      mediaHash: "same-video",
      thumbnailHash: "same-thumbnail",
    });
  });

  it("creates a new pull key when metadata changes for the same video", () => {
    const local = entry();
    const firstRemote = entry({
      revision: { counter: 2, deviceId: "device-b" },
      metadataHash: "metadata-b",
    });
    const secondRemote = entry({
      revision: { counter: 3, deviceId: "device-b" },
      metadataHash: "metadata-c",
    });

    const firstComparison = compareSyncManifests([local], [firstRemote]);
    const secondComparison = compareSyncManifests([local], [secondRemote]);

    expect(createPullSyncKey(firstComparison, [firstRemote])).not.toBe(
      createPullSyncKey(secondComparison, [secondRemote]),
    );
  });

  it("returns no pull key after libraries converge", () => {
    const manifest = [entry()];
    expect(createPullSyncKey(compareSyncManifests(manifest, manifest), manifest)).toBeNull();
  });
});
