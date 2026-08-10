export type DancerFacing = "front" | "back";

export type DancerFacingChange = {
  id: string;
  time: number;
  facing: DancerFacing;
  anchorX?: number;
};

export type DancerTransform = {
  mirrored: boolean;
  offsetX: number;
};

export function getDancerFacingAtTime(
  changes: DancerFacingChange[],
  currentTime: number,
): DancerFacing {
  let activeChange: DancerFacingChange | undefined;

  for (const change of changes) {
    if (
      change.time <= currentTime
      && (!activeChange || change.time >= activeChange.time)
    ) {
      activeChange = change;
    }
  }

  return activeChange?.facing ?? "front";
}

export function shouldMirrorVideo(
  mirrorFrontView: boolean,
  facing: DancerFacing,
): boolean {
  return facing === "back" ? !mirrorFrontView : mirrorFrontView;
}

export function getDancerTransformAtTime(
  changes: DancerFacingChange[],
  currentTime: number,
  mirrorFrontView: boolean,
): DancerTransform {
  let mirrored = shouldMirrorVideo(mirrorFrontView, "front");
  let offsetX = 0;

  const activeChanges = changes
    .filter((change) => change.time <= currentTime)
    .sort((left, right) => left.time - right.time);

  for (const change of activeChanges) {
    const nextMirrored = shouldMirrorVideo(mirrorFrontView, change.facing);

    if (nextMirrored !== mirrored && change.anchorX !== undefined) {
      const anchorX = Math.min(1, Math.max(0, change.anchorX));
      const previousPosition = mirrored ? 1 - anchorX : anchorX;
      const nextPosition = nextMirrored ? 1 - anchorX : anchorX;
      offsetX += previousPosition - nextPosition;
    }

    mirrored = nextMirrored;
  }

  return { mirrored, offsetX };
}

export function upsertDancerFacingChange(
  changes: DancerFacingChange[],
  nextChange: DancerFacingChange,
): DancerFacingChange[] {
  const withoutMatchingTime = changes.filter(
    (change) => change.time !== nextChange.time,
  );

  return [...withoutMatchingTime, nextChange].sort(
    (left, right) => left.time - right.time,
  );
}

export function findDancerFacingChangeNearTime(
  changes: DancerFacingChange[],
  currentTime: number,
  tolerance = 0.05,
): DancerFacingChange | undefined {
  return changes.find(
    (change) => Math.abs(change.time - currentTime) <= tolerance,
  );
}
