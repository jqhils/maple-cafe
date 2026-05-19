import type { QueueTrack } from '../types';
import type { PlayerStatus } from '../hooks/usePlayer';

export function NowPlaying({
  track,
  status,
}: {
  track: QueueTrack | null;
  status: PlayerStatus;
}) {
  if (!track) return null;
  const sub = [track.artist, track.year].filter(Boolean).join(' · ');
  return (
    <div className="now-playing">
      <div className="np-eyebrow">
        {status === 'buffering'
          ? 'buffering…'
          : status === 'playing'
            ? 'now playing'
            : 'paused'}
      </div>
      <div className="np-title" title={track.title}>
        {track.title}
      </div>
      <div className="np-sub">{sub}</div>
      {track.where && <div className="np-where">{track.where}</div>}
    </div>
  );
}
