import { describe, expect, it } from "vitest";
import {
  findDancerFacingChangeNearTime,
  getDancerFacingAtTime,
  getDancerTransformAtTime,
  shouldMirrorVideo,
  upsertDancerFacingChange,
  type DancerFacingChange,
} from "./dancerFacing";

const changes: DancerFacingChange[] = [
  { id: "front-again", time: 20, facing: "front" },
  { id: "back", time: 10, facing: "back" },
];

describe("shouldMirrorVideo", () => {
  it.each([
    { mirrorFrontView: true, facing: "front" as const, expected: true },
    { mirrorFrontView: true, facing: "back" as const, expected: false },
    { mirrorFrontView: false, facing: "front" as const, expected: false },
    { mirrorFrontView: false, facing: "back" as const, expected: true },
  ])(
    "returns $expected when mirrorFrontView=$mirrorFrontView and facing=$facing",
    ({ mirrorFrontView, facing, expected }) => {
      expect(shouldMirrorVideo(mirrorFrontView, facing)).toBe(expected);
    },
  );
});

describe("getDancerFacingAtTime", () => {
  it("defaults to front before first marker", () => {
    expect(getDancerFacingAtTime(changes, 5)).toBe("front");
  });

  it("uses marker starting at exact timestamp", () => {
    expect(getDancerFacingAtTime(changes, 10)).toBe("back");
  });

  it("finds latest marker without requiring sorted input", () => {
    expect(getDancerFacingAtTime(changes, 25)).toBe("front");
  });
});

describe("getDancerTransformAtTime", () => {
  it("keeps dancer position fixed when changing from normal to mirrored", () => {
    expect(getDancerTransformAtTime([
      { id: "back", time: 10, facing: "back", anchorX: 0.75 },
    ], 10, false)).toEqual({ mirrored: true, offsetX: 0.5 });
  });

  it("accumulates offsets so later flips stay continuous", () => {
    const transform = getDancerTransformAtTime([
      { id: "back", time: 10, facing: "back", anchorX: 0.75 },
      { id: "front", time: 20, facing: "front", anchorX: 0.6 },
    ], 20, false);

    expect(transform.mirrored).toBe(false);
    expect(transform.offsetX).toBeCloseTo(0.3);
  });

  it("keeps legacy marker behavior when anchor is missing", () => {
    expect(getDancerTransformAtTime([
      { id: "back", time: 10, facing: "back" },
    ], 10, false)).toEqual({ mirrored: true, offsetX: 0 });
  });
});

describe("dancer facing marker editing", () => {
  it("sorts markers and replaces marker at matching timestamp", () => {
    const result = upsertDancerFacingChange(changes, {
      id: "replacement",
      time: 10,
      facing: "front",
    });

    expect(result).toEqual([
      { id: "replacement", time: 10, facing: "front" },
      { id: "front-again", time: 20, facing: "front" },
    ]);
  });

  it("finds marker near playhead", () => {
    expect(findDancerFacingChangeNearTime(changes, 10.04)?.id).toBe("back");
    expect(findDancerFacingChangeNearTime(changes, 10.06)).toBeUndefined();
  });
});
