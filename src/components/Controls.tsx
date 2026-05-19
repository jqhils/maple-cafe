import { useRef, type CSSProperties } from 'react';
import {
  Next,
  Pause,
  Play,
  Prev,
  Shuffle,
  VolumeHigh,
  VolumeMute,
} from './Icons';

export function Controls({
  isPlaying,
  isShuffle,
  volume,
  disabled,
  onTogglePlay,
  onNext,
  onPrev,
  onToggleShuffle,
  onVolume,
}: {
  isPlaying: boolean;
  isShuffle: boolean;
  volume: number;
  disabled: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleShuffle: () => void;
  onVolume: (v: number) => void;
}) {
  // Remember the last non-zero volume so the mute toggle can restore it.
  const lastVol = useRef(volume || 0.7);
  if (volume > 0) lastVol.current = volume;
  const muted = volume === 0;

  return (
    <div className="controls">
      <button
        className={`icon-btn${isShuffle ? ' on' : ''}`}
        onClick={onToggleShuffle}
        aria-label="Shuffle"
        aria-pressed={isShuffle}
        disabled={disabled}
      >
        <Shuffle />
      </button>

      <button
        className="icon-btn"
        onClick={onPrev}
        aria-label="Previous track"
        disabled={disabled}
      >
        <Prev />
      </button>

      <button
        className="play-btn"
        onClick={onTogglePlay}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        disabled={disabled}
      >
        {isPlaying ? <Pause size={26} /> : <Play size={26} />}
      </button>

      <button
        className="icon-btn"
        onClick={onNext}
        aria-label="Next track"
        disabled={disabled}
      >
        <Next />
      </button>

      <div className="volume">
        <button
          className="icon-btn"
          onClick={() => onVolume(muted ? lastVol.current : 0)}
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeMute /> : <VolumeHigh />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => onVolume(Number(e.target.value))}
          aria-label="Volume"
          style={{ '--pct': `${volume * 100}%` } as CSSProperties}
        />
      </div>
    </div>
  );
}
