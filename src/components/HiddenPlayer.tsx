import ReactPlayer from 'react-player/youtube';

// Audio-only YouTube playback — the same approach as the reference
// maplestory-music site. The iframe is rendered 0x0 off-screen; only the
// audio matters.
export function HiddenPlayer({
  youtubeId,
  playing,
  volume,
  onEnded,
  onError,
  onPlay,
  onPause,
  onBuffer,
}: {
  youtubeId: string | null;
  playing: boolean;
  volume: number;
  onEnded: () => void;
  onError: () => void;
  onPlay: () => void;
  onPause: () => void;
  onBuffer: () => void;
}) {
  if (!youtubeId) return null;
  return (
    <div className="hidden-player" aria-hidden>
      <ReactPlayer
        url={`https://www.youtube.com/watch?v=${youtubeId}`}
        playing={playing}
        volume={volume}
        width="320"
        height="180"
        config={{
          playerVars: {
            playsinline: 1,
            modestbranding: 1,
            rel: 0,
            // Quiets the YouTube iframe API postMessage origin-mismatch
            // warning during init.
            origin:
              typeof window !== 'undefined' ? window.location.origin : '',
          },
        }}
        onEnded={onEnded}
        onError={onError}
        onPlay={onPlay}
        onPause={onPause}
        onBuffer={onBuffer}
      />
    </div>
  );
}
