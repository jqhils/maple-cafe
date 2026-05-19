import { useState, type CSSProperties } from 'react';
import { SCENES } from '../data/scenes';
import { Chevron, Grid } from './Icons';

const BASE = import.meta.env.BASE_URL;

export function SceneSwitcher({
  activeId,
  onChange,
}: {
  activeId: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const idx = Math.max(
    0,
    SCENES.findIndex((s) => s.id === activeId),
  );
  const scene = SCENES[idx];
  const step = (d: number) =>
    onChange(SCENES[(idx + d + SCENES.length) % SCENES.length].id);

  return (
    <div className="switcher">
      <div className="switcher-bar">
        <button
          className="icon-btn"
          onClick={() => step(-1)}
          aria-label="Previous scene"
        >
          <span className="flip">
            <Chevron />
          </span>
        </button>
        <div className="switcher-label">
          <span className="sw-name">{scene.name}</span>
          <span className="sw-area">{scene.area}</span>
        </div>
        <button
          className="icon-btn"
          onClick={() => step(1)}
          aria-label="Next scene"
        >
          <Chevron />
        </button>
        <button
          className={`icon-btn${open ? ' on' : ''}`}
          onClick={() => setOpen((o) => !o)}
          aria-label="All scenes"
          aria-pressed={open}
        >
          <Grid />
        </button>
      </div>

      {open && (
        <div className="scene-grid">
          {SCENES.map((s) => (
            <button
              key={s.id}
              className={`scene-card${s.id === activeId ? ' is-active' : ''}`}
              onClick={() => {
                onChange(s.id);
                setOpen(false);
              }}
              style={{ '--card': s.accent } as CSSProperties}
            >
              <img
                src={`${BASE}scenes/${s.id}-thumb.webp`}
                alt=""
                loading="lazy"
                draggable={false}
              />
              <span>{s.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
