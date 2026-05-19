import { useEffect, useRef, useState } from 'react';
import { SCENES } from '../data/scenes';
import { MapleLeaves } from './MapleLeaves';

const BASE = import.meta.env.BASE_URL;
const sceneSrc = (id: string) => `${BASE}scenes/${id}.webp`;

// Fullscreen background that crossfades between scenes. Visited scenes stay
// mounted so switching back is instant; the active one fades in with a slow
// Ken-Burns drift.
export function SceneBackground({
  activeId,
  accent,
}: {
  activeId: string;
  accent: string;
}) {
  const [seen, setSeen] = useState<string[]>([activeId]);
  const lastAccent = useRef(accent);

  useEffect(() => {
    setSeen((s) => (s.includes(activeId) ? s : [...s, activeId]));
  }, [activeId]);

  // Smoothly transition the page accent variable.
  useEffect(() => {
    lastAccent.current = accent;
    document.documentElement.style.setProperty('--accent', accent);
  }, [accent]);

  return (
    <div className="scene-bg" aria-hidden>
      {seen.map((id) => (
        <div
          key={id}
          className={`scene-layer${id === activeId ? ' is-active' : ''}`}
        >
          <img
            src={sceneSrc(id)}
            alt={SCENES.find((s) => s.id === id)?.name ?? ''}
            draggable={false}
          />
        </div>
      ))}
      <div className="scene-vignette" />
      <MapleLeaves color={accent} />
    </div>
  );
}
