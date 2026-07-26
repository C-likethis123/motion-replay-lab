
import { memo, useCallback } from "react";
import { Bookmark, FlipHorizontal, Pause, Play } from "lucide-react";
import { TapToBpmControl } from "./TapToBpmControl";
import { formatTime } from "../lib/bpm";
import type { DanceVideo } from "../lib/videos";
import type { WebVideoPlayer } from "../hooks/useWebVideoPlayer";
import {
  findDancerFacingChangeNearTime,
  getDancerFacingAtTime,
  type DancerFacing,
} from "../lib/dancerFacing";
import "./VideoPlaybackControls.css";
import { TimelineMarkers } from "./TimelineMarkers";

type VideoPlaybackControlsProps = {
  player: Omit<WebVideoPlayer, "setVideoNode">;
  video: DanceVideo;
  mirrored: boolean;
  onMirroredChange: (mirrored: boolean) => void;
  onMarkDancerFacing: (facing: DancerFacing, time: number) => void;
  onRemoveDancerFacingChange: (id: string) => void;

  showTapBpm?: boolean;
  onBpmChange?: (bpm: number) => void;
  onAddBookmark: (time: number) => void;
};

export const VideoPlaybackControls = memo(function VideoPlaybackControls({
  player,
  video,
  mirrored,
  onMirroredChange,
  onMarkDancerFacing,
  onRemoveDancerFacingChange,
  showTapBpm = false,
  onBpmChange,
  onAddBookmark,
}: VideoPlaybackControlsProps) {
  const { currentTime, isPlaying, duration } = player;
  const dancerFacing = getDancerFacingAtTime(
    video.dancerFacingChanges,
    currentTime,
  );
  const nearbyFacingChange = findDancerFacingChangeNearTime(
    video.dancerFacingChanges,
    currentTime,
  );
  const markerTime = Math.round(currentTime * 100) / 100;

  const jumpCounts = useCallback((counts: number) => {
    if (!video.countSeconds) return;
    const gridStart = video.firstEightCountTimestamp ?? video.firstBeatTimestamp ?? 0;
    const currentBeat = Math.round((currentTime - gridStart) / video.countSeconds);
    const targetBeat = currentBeat + counts;
    player.seekTo(Math.max(0, gridStart + targetBeat * video.countSeconds));
  }, [currentTime, video.countSeconds, video.firstEightCountTimestamp, video.firstBeatTimestamp, player]);

  const togglePlay = useCallback(() => {
    if (player.isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  }, [player]);

  const seek = useCallback((time: number) => {
      player.seekTo(time);
  }, [player]);

  return (
    <div className="playback-controls">
      <div className="timeline-container">
        <div className="time-display">
          <span>{formatTime(currentTime)}</span>
          <span className="bpm-display">{video.bpm ? `${video.bpm} BPM` : ""}</span>
          <span>{formatTime(duration)}</span>
        </div>
        <div className="slider-wrapper">
          <TimelineMarkers
            sections={video.sections}
            dancerFacingChanges={video.dancerFacingChanges}
            duration={duration}
            onSeek={seek}
          />
          <input
            type="range"
            className="progress-slider"
            min={0}
            max={duration || 1}
            value={currentTime}
            onChange={(e) => player.seekTo(parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="bottom-controls">
        <div className="mirror-speed-group">
          <label className="mirror-toggle">
            <FlipHorizontal size={18} />
            <span>Mirror front view</span>
            <input
              type="checkbox"
              checked={mirrored}
              onChange={(e) => onMirroredChange(e.target.checked)}
              aria-label="Mirror video when dancer faces front"
            />
          </label>

          <div className="speed-controls">
            {[0.25, 0.5, 0.75, 1].map((speed) => (
              <button
                key={speed}
                className={`speed-button ${player.playbackRate === speed ? "active" : ""}`}
                onClick={() => player.setRate(speed)}
                aria-pressed={player.playbackRate === speed}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>

        <div className="facing-controls" aria-label="Dancer view markers">
          <span className="facing-status">
            View: {dancerFacing === "front" ? "Front" : "Back"}
          </span>
          <button
            type="button"
            className={`facing-button ${dancerFacing === "front" ? "active" : ""}`}
            onClick={() => onMarkDancerFacing("front", markerTime)}
          >
            Mark front
          </button>
          <button
            type="button"
            className={`facing-button ${dancerFacing === "back" ? "active" : ""}`}
            onClick={() => onMarkDancerFacing("back", markerTime)}
          >
            Mark back
          </button>
          {nearbyFacingChange && (
            <button
              type="button"
              className="facing-button"
              onClick={() => onRemoveDancerFacingChange(nearbyFacingChange.id)}
            >
              Remove marker
            </button>
          )}
        </div>

        <div className="controls-group">
          <button className="playback-button count-button" onClick={() => jumpCounts(-8)} disabled={!video.countSeconds} aria-label="Back 8 counts">-8</button>
          <button className="playback-button count-button" onClick={() => jumpCounts(-1)} disabled={!video.countSeconds} aria-label="Back 1 count">-1</button>
          <button className="playback-button play-toggle-button" onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Play"}>
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <button className="playback-button count-button" onClick={() => jumpCounts(1)} disabled={!video.countSeconds} aria-label="Forward 1 count">+1</button>
          <button className="playback-button count-button" onClick={() => jumpCounts(8)} disabled={!video.countSeconds} aria-label="Forward 8 counts">+8</button>
          <button className="playback-button bookmark-button" onClick={() => onAddBookmark(currentTime)}>
            <Bookmark size={16} />
            <span>Bookmark</span>
          </button>
        </div>

        {showTapBpm && onBpmChange && (
          <div className="additional-controls">
            <TapToBpmControl
              onBpmChange={onBpmChange}
            />
          </div>
        )}
      </div>
    </div>
  );
});
