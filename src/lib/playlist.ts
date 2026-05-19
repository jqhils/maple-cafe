import type { BgmTrack, QueueTrack, Scene } from '../types';

// bgm.json (vendored maplebgm-db `prod` snapshot) is served as a static
// asset and fetched once on load — keeps it out of the JS bundle.
const BGM_URL = `${import.meta.env.BASE_URL}data/bgm.json`;

let cache: BgmTrack[] | null = null;

export async function loadBgm(): Promise<BgmTrack[]> {
  if (cache) return cache;
  const res = await fetch(BGM_URL);
  if (!res.ok) throw new Error(`Failed to load BGM database (${res.status})`);
  const all = (await res.json()) as BgmTrack[];
  // Playable = has a youtube id and isn't a minor/segment cut.
  cache = all.filter((t) => !!t.youtube && !t.decoration?.minorTrack);
  return cache;
}

function toQueueTrack(t: BgmTrack): QueueTrack {
  return {
    id: t.youtube,
    title: t.metadata.title || t.filename,
    artist: t.metadata.artist || t.metadata.albumArtist || 'Wizet',
    year: t.metadata.year || '',
    where: t.description,
  };
}

// De-dupe by youtube id, preserving order.
function dedupe(tracks: QueueTrack[]): QueueTrack[] {
  const seen = new Set<string>();
  return tracks.filter((t) => (seen.has(t.id) ? false : seen.add(t.id)));
}

// Themed queue for a scene: exact `mark` matches plus optional keyword
// matches against description/title. Falls back to the full pool.
export function buildSceneQueue(scene: Scene, all: BgmTrack[]): QueueTrack[] {
  const marks = new Set(scene.marks);
  const keywords = (scene.keywords ?? []).map((k) => k.toLowerCase());

  const matched = all.filter((t) => {
    if (marks.has(t.mark)) return true;
    if (keywords.length === 0) return false;
    const hay = `${t.description} ${t.metadata.title}`.toLowerCase();
    return keywords.some((k) => hay.includes(k));
  });

  const queue = dedupe(matched.map(toQueueTrack));
  return queue.length > 0 ? queue : dedupe(all.map(toQueueTrack));
}

// Fisher–Yates — returns a new array, original untouched.
export function shuffle<T>(input: T[]): T[] {
  const a = input.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
