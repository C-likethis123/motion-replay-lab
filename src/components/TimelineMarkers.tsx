import { Bookmark } from 'lucide-react';
import type { PracticeSection } from '../lib/db';
import type { DancerFacingChange } from '../lib/dancerFacing';
import './TimelineMarkers.css';

interface TimelineMarkersProps {
  sections: PracticeSection[];
  dancerFacingChanges: DancerFacingChange[];
  duration: number;
  onSeek: (time: number) => void;
}

export function TimelineMarkers({
  sections,
  dancerFacingChanges,
  duration,
  onSeek,
}: TimelineMarkersProps) {
  if (duration === 0) return null;

  return (
    <div className="timeline-markers-container">
      {sections.map((section) => {
        const progress = Math.min(Math.max(section.start / duration, 0), 1);
        const left = `${progress * 100}%`;
        return (
          <Bookmark
            key={section.id}
            className="timeline-marker"
            style={{ left }}
            onClick={(e) => {
              e.stopPropagation();
              onSeek(section.start);
            }}
            aria-label={section.label}
            size={12}
          />
        );
      })}
      {dancerFacingChanges.map((change) => {
        const progress = Math.min(Math.max(change.time / duration, 0), 1);
        return (
          <button
            key={change.id}
            type="button"
            className={`facing-timeline-marker facing-${change.facing}`}
            style={{ left: `${progress * 100}%` }}
            onClick={(event) => {
              event.stopPropagation();
              onSeek(change.time);
            }}
            aria-label={`${change.facing === "front" ? "Front" : "Back"} view at ${change.time.toFixed(1)} seconds`}
            title={`${change.facing === "front" ? "Front" : "Back"} view at ${change.time.toFixed(1)}s`}
          >
            {change.facing === "front" ? "F" : "B"}
          </button>
        );
      })}
    </div>
  );
}
