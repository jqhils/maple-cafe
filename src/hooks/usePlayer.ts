import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BgmTrack, QueueTrack, Scene } from '../types';
import { DEFAULT_SCENE_ID, SCENES } from '../data/scenes';
import { buildSceneQueue, loadBgm, shuffle } from '../lib/playlist';

const STORAGE_KEY = 'maple-cafe:v1';

type Persisted = { sceneId: string; volume: number; isShuffle: boolean };

function readPersisted(): Persisted {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return {
      sceneId: typeof p.sceneId === 'string' ? p.sceneId : DEFAULT_SCENE_ID,
      volume: typeof p.volume === 'number' ? p.volume : 0.7,
      isShuffle: !!p.isShuffle,
    };
  } catch {
    return { sceneId: DEFAULT_SCENE_ID, volume: 0.7, isShuffle: false };
  }
}

function sceneById(id: string): Scene {
  return SCENES.find((s) => s.id === id) ?? SCENES[0];
}

export type PlayerStatus = 'loading' | 'idle' | 'buffering' | 'playing' | 'error';

export function usePlayer() {
  const init = useMemo(readPersisted, []);

  const [scene, setScene] = useState<Scene>(() => sceneById(init.sceneId));
  const [queue, setQueue] = useState<QueueTrack[]>([]);
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShuffle, setIsShuffle] = useState(init.isShuffle);
  const [volume, setVolume] = useState(init.volume);
  const [status, setStatus] = useState<PlayerStatus>('loading');

  const bgmRef = useRef<BgmTrack[] | null>(null);
  // True once the user has pressed play at least once (YouTube autoplay
  // requires a gesture — same as lofi.cafe).
  const startedRef = useRef(false);
  // Consecutive playback errors — bail out instead of looping forever.
  const errStreak = useRef(0);

  const orderQueue = useCallback(
    (q: QueueTrack[], shuffled: boolean) => (shuffled ? shuffle(q) : q),
    [],
  );

  // Load the BGM database once, then build the initial scene queue.
  useEffect(() => {
    let alive = true;
    loadBgm()
      .then((all) => {
        if (!alive) return;
        bgmRef.current = all;
        setQueue(orderQueue(buildSceneQueue(scene, all), init.isShuffle));
        setStatus('idle');
      })
      .catch(() => alive && setStatus('error'));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist preferences.
  useEffect(() => {
    const data: Persisted = { sceneId: scene.id, volume, isShuffle };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* ignore quota / privacy mode */
    }
  }, [scene.id, volume, isShuffle]);

  const current: QueueTrack | null = queue[index] ?? null;

  const play = useCallback(() => {
    if (!queue.length) return;
    startedRef.current = true;
    errStreak.current = 0;
    setIsPlaying(true);
  }, [queue.length]);

  const pause = useCallback(() => setIsPlaying(false), []);

  const togglePlay = useCallback(() => {
    if (isPlaying) pause();
    else play();
  }, [isPlaying, play, pause]);

  const next = useCallback(() => {
    setIndex((i) => (queue.length ? (i + 1) % queue.length : 0));
  }, [queue.length]);

  const prev = useCallback(() => {
    setIndex((i) =>
      queue.length ? (i - 1 + queue.length) % queue.length : 0,
    );
  }, [queue.length]);

  const toggleShuffle = useCallback(() => {
    setIsShuffle((on) => {
      const nowShuffle = !on;
      setQueue((q) => {
        if (!q.length) return q;
        const playing = q[index];
        const base = buildSceneQueue(scene, bgmRef.current ?? []);
        const ordered = nowShuffle ? shuffle(base) : base;
        // Keep the current track playing across the reorder.
        const at = ordered.findIndex((t) => t.id === playing?.id);
        if (at > 0) {
          const [t] = ordered.splice(at, 1);
          ordered.unshift(t);
        }
        setIndex(0);
        return ordered;
      });
      return nowShuffle;
    });
  }, [index, scene]);

  const changeScene = useCallback(
    (id: string) => {
      const s = sceneById(id);
      setScene(s);
      const q = orderQueue(
        buildSceneQueue(s, bgmRef.current ?? []),
        isShuffle,
      );
      setQueue(q);
      setIndex(0);
      errStreak.current = 0;
      if (startedRef.current) setIsPlaying(true);
    },
    [isShuffle, orderQueue],
  );

  // react-player event glue.
  const onEnded = useCallback(() => {
    errStreak.current = 0;
    next();
  }, [next]);

  const onError = useCallback(() => {
    // Dead / region-blocked video — skip ahead, but stop if the whole
    // queue is unplayable.
    errStreak.current += 1;
    if (errStreak.current >= Math.max(5, queue.length)) {
      setIsPlaying(false);
      setStatus('error');
      return;
    }
    next();
  }, [next, queue.length]);

  const onBuffer = useCallback(() => setStatus('buffering'), []);
  const onPlay = useCallback(() => {
    errStreak.current = 0;
    setStatus('playing');
  }, []);
  const onPause = useCallback(
    () => setStatus((s) => (s === 'error' ? s : 'idle')),
    [],
  );

  return {
    scene,
    queue,
    index,
    current,
    isPlaying,
    isShuffle,
    volume,
    status,
    started: startedRef.current,
    play,
    pause,
    togglePlay,
    next,
    prev,
    toggleShuffle,
    setVolume,
    changeScene,
    onEnded,
    onError,
    onBuffer,
    onPlay,
    onPause,
  };
}
