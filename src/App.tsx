import { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';
import { usePlayer } from './hooks/usePlayer';
import { SceneBackground } from './components/SceneBackground';
import { HiddenPlayer } from './components/HiddenPlayer';
import { Controls } from './components/Controls';
import { NowPlaying } from './components/NowPlaying';
import { SceneSwitcher } from './components/SceneSwitcher';
import { Play } from './components/Icons';

export default function App() {
  const p = usePlayer();
  const loading = p.status === 'loading';
  const fatal = p.status === 'error' && p.queue.length === 0;

  // Auto-hide the chrome after a few idle seconds while playing (lofi.cafe).
  const [active, setActive] = useState(true);
  const timer = useRef<number | undefined>(undefined);
  const wake = useCallback(() => {
    setActive(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(false), 3800);
  }, []);
  useEffect(() => {
    wake();
    const onMove = () => wake();
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchstart', onMove);
    window.addEventListener('keydown', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchstart', onMove);
      window.removeEventListener('keydown', onMove);
      window.clearTimeout(timer.current);
    };
  }, [wake]);

  const showChrome = active || !p.isPlaying || !p.started;

  return (
    <div className={`app${showChrome ? '' : ' ui-hidden'}`}>
      <SceneBackground activeId={p.scene.id} accent={p.scene.accent} />

      <HiddenPlayer
        youtubeId={p.current?.id ?? null}
        playing={p.isPlaying}
        volume={p.volume}
        onEnded={p.onEnded}
        onError={p.onError}
        onPlay={p.onPlay}
        onPause={p.onPause}
        onBuffer={p.onBuffer}
      />

      <header className="top">
        <div className="brand">
          <span className="brand-leaf" aria-hidden>
            🍁
          </span>
          maple&nbsp;café
        </div>
        <SceneSwitcher activeId={p.scene.id} onChange={p.changeScene} />
      </header>

      {!p.started && (
        <div className="intro">
          <div className="intro-card">
            <div className="intro-leaf" aria-hidden>
              🍁
            </div>
            <h1>maple café</h1>
            <p>
              {fatal
                ? 'Could not reach the music library. Check your connection and reload.'
                : 'cozy maplestory beats to relax / grind to'}
            </p>
            <button
              className="intro-play"
              onClick={p.play}
              disabled={loading || fatal}
            >
              <Play size={28} />
              <span>{loading ? 'brewing…' : 'press play'}</span>
            </button>
          </div>
        </div>
      )}

      <footer className="bottom">
        <NowPlaying track={p.current} status={p.status} />
        <Controls
          isPlaying={p.isPlaying}
          isShuffle={p.isShuffle}
          volume={p.volume}
          disabled={p.queue.length === 0}
          onTogglePlay={p.togglePlay}
          onNext={p.next}
          onPrev={p.prev}
          onToggleShuffle={p.toggleShuffle}
          onVolume={p.setVolume}
        />
      </footer>
    </div>
  );
}
