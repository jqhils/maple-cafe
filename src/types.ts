// Shape of a record in src/data/bgm.json (maplebgm-db `prod` schema).
export interface BgmTrack {
  description: string;
  filename: string;
  mark: string;
  metadata: {
    albumArtist?: string;
    artist?: string;
    title: string;
    subtitle?: string;
    year?: string;
  };
  source: {
    client?: string;
    date?: string;
    structure: string;
    version?: string;
  };
  youtube: string;
  decoration?: {
    minorTrack?: boolean;
  };
}

// A curated background scene tied to a MapleStory map.
export interface Scene {
  id: string;
  name: string;
  area: string;
  // maplestory.io map id + render version, used by scripts/generate-scenes.ts.
  mapId: number;
  version: string;
  // Accent color used to tint the UI for this scene.
  accent: string;
  // Vivid visual brief fed to GPT Image 2 (see scripts/generate-scenes.ts).
  art: string;
  // Tracks whose `mark` exactly equals one of these belong to the scene.
  marks: string[];
  // Case-insensitive substrings matched against description/title to widen
  // the pool when `marks` alone is thin (e.g. Sleepywood, Lith Harbor).
  keywords?: string[];
}

// A playable track resolved into the current queue.
export interface QueueTrack {
  id: string; // youtube id
  title: string;
  artist: string;
  year: string;
  where: string; // human description of where it plays
}
