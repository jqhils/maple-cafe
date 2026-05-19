import { useEffect, useRef } from 'react';

// Lightweight drifting maple-leaf particles drawn on a canvas — gives the
// still painted backgrounds a gentle sense of life (like lofi.cafe's rain).
export function MapleLeaves({ color }: { color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    type Leaf = {
      x: number;
      y: number;
      s: number;
      vx: number;
      vy: number;
      rot: number;
      vr: number;
      sway: number;
      phase: number;
    };
    const leaves: Leaf[] = [];

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round((w * h) / 90000) + 8;
      while (leaves.length < target) leaves.push(spawn(true));
      leaves.length = Math.min(leaves.length, target);
    };

    const spawn = (anywhere: boolean): Leaf => ({
      x: Math.random() * (w || 1),
      y: anywhere ? Math.random() * (h || 1) : -20,
      s: 7 + Math.random() * 11,
      vx: -0.25 - Math.random() * 0.4,
      vy: 0.3 + Math.random() * 0.5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.03,
      sway: 0.4 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
    });

    const drawLeaf = (l: Leaf) => {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = color;
      const s = l.s;
      // Stylized 5-point maple silhouette.
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const tipX = Math.cos(a) * s;
        const tipY = Math.sin(a) * s;
        const a2 = a + Math.PI / 5;
        const inX = Math.cos(a2) * s * 0.42;
        const inY = Math.sin(a2) * s * 0.42;
        if (i === 0) ctx.moveTo(tipX, tipY);
        else ctx.lineTo(tipX, tipY);
        ctx.lineTo(inX, inY);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    let t = 0;
    const tick = () => {
      t += 0.016;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i];
        l.x += l.vx + Math.sin(t * l.sway + l.phase) * 0.5;
        l.y += l.vy;
        l.rot += l.vr;
        if (l.y > h + 24 || l.x < -24) leaves[i] = spawn(false);
        drawLeaf(l);
      }
      raf = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [color]);

  return <canvas ref={ref} className="leaves" aria-hidden />;
}
