/**
 * One-time asset pipeline (run locally, output committed).
 *
 *   npm run gen:scenes              # all missing scenes + logo
 *   npm run gen:scenes -- --force   # regenerate everything
 *   npm run gen:scenes -- --only henesys,orbis
 *
 * For each curated scene it asks the codex CLI's built-in GPT Image 2 tool
 * to paint a cozy 16:9 lo-fi wallpaper from the scene's `art` brief, then
 * optimizes the result into webp (full + thumb) with sharp.
 *
 * Text-to-image (no reference download): the maplestory.io render endpoint
 * is large and heavily throttled; the named locale + a vivid brief is a far
 * more reliable and better-looking source. codex must be logged in
 * (`codex login status`). No OPENAI_API_KEY needed.
 */
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SCENES } from '../src/data/scenes.ts';

// codex's built-in GPT Image 2 tool reliably deposits the generated PNG
// here; the agent's subsequent "copy file / reply DONE" step is flaky and
// slow, so we harvest the image directly instead of trusting it.
const GEN_DIR = join(homedir(), '.codex', 'generated_images');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW_DIR = join(ROOT, '.gen', 'raw');
const OUT_DIR = join(ROOT, 'public', 'scenes');

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const onlyArg = args.find((a) => a.startsWith('--only'));
const ONLY = onlyArg
  ? (args[args.indexOf(onlyArg) + 1] ?? onlyArg.split('=')[1] ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

for (const d of [RAW_DIR, OUT_DIR]) mkdirSync(d, { recursive: true });

const STYLE =
  'Cozy lo-fi study/relax wallpaper in the spirit of lofi.cafe: one calm, ' +
  'atmospheric 16:9 landscape illustration. Soft hand-painted anime ' +
  'aesthetic, warm muted palette, gentle volumetric light, faint film ' +
  'grain, dreamy depth of field, peaceful and still. No characters, no ' +
  'people, no UI, no text, no logos, no watermarks, no borders.';

function sleepMs(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// Newest image file under GEN_DIR modified at/after `since` (ms epoch).
function newestImageSince(since: number): string | null {
  let best: { path: string; m: number } | null = null;
  let sessions: string[];
  try {
    sessions = readdirSync(GEN_DIR);
  } catch {
    return null;
  }
  for (const s of sessions) {
    const dir = join(GEN_DIR, s);
    let files: string[];
    try {
      files = readdirSync(dir);
    } catch {
      continue;
    }
    for (const f of files) {
      if (!/\.(png|webp|jpe?g)$/i.test(f)) continue;
      const p = join(dir, f);
      const m = statSync(p).mtimeMs;
      if (m >= since && (!best || m > best.m)) best = { path: p, m };
    }
  }
  return best?.path ?? null;
}

// Run codex once per scene (strictly sequential — never run this script
// concurrently with another codex session or harvested images cross-
// contaminate). codex deposits the generated PNG under GEN_DIR; we copy the
// newest one out. `model_reasoning_effort=low` overrides the user's global
// xhigh, which stalls on reconnects for image work.
function codexImage(prompt: string, outPng: string) {
  const full = `${prompt}\n\nStyle: ${STYLE}\n\nUse ONLY your built-in image generation tool (GPT Image 2). Generate one wide 16:9 landscape image. Do not write code, do not call any external API, do not copy or move files. Once the image has been generated, reply with exactly: DONE`;
  const argv = [
    'exec',
    '--skip-git-repo-check',
    '--sandbox',
    'workspace-write',
    '-c',
    'approval_policy="never"',
    '-c',
    'model_reasoning_effort="low"',
    '-C',
    ROOT,
  ];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const start = Date.now();
    try {
      // execFileSync + `input` reliably delivers the prompt over stdin and
      // waits for codex to fully exit (it replies DONE and exits in
      // ~2-3 min). No spawn/detached, no pkill — those caused orphaned
      // codex binaries to pile up and cross-contaminate. The timeout is
      // just a stall guard; Node SIGKILLs the whole child on timeout.
      execFileSync('codex', argv, {
        input: full,
        stdio: ['pipe', 'ignore', 'ignore'],
        timeout: 8 * 60 * 1000,
        killSignal: 'SIGKILL',
      });
    } catch {
      /* timeout / non-zero exit — we still harvest below */
    }
    sleepMs(1500);
    const img = newestImageSince(start - 4000);
    if (img) {
      copyFileSync(img, outPng);
      return;
    }
    if (attempt < 2) console.log(`  …no image yet, retry 2/2`);
  }
  throw new Error(`codex produced no image for ${outPng}`);
}

async function optimize(srcPng: string, id: string) {
  const base = sharp(srcPng).rotate();
  await base
    .clone()
    .resize(1920, 1080, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(join(OUT_DIR, `${id}.webp`));
  await base
    .clone()
    .resize(480, 270, { fit: 'cover', position: 'attention' })
    .webp({ quality: 70 })
    .toFile(join(OUT_DIR, `${id}-thumb.webp`));
}

async function generateScene(scene: (typeof SCENES)[number]) {
  const out = join(OUT_DIR, `${scene.id}.webp`);
  if (!FORCE && existsSync(out)) {
    console.log(`• ${scene.id}: exists, skipping`);
    return;
  }
  console.log(`▸ ${scene.id}: generating art (GPT Image 2)…`);
  const raw = join(RAW_DIR, `${scene.id}.png`);
  codexImage(
    `MapleStory locale "${scene.name}" (${scene.area}). Scene: ${scene.art}.`,
    raw,
  );
  console.log(`▸ ${scene.id}: optimizing…`);
  await optimize(raw, scene.id);
  console.log(`✓ ${scene.id}: done`);
}

async function generateLogo() {
  const logo = join(ROOT, 'public', 'maple-cafe-logo.png');
  if (!FORCE && existsSync(logo)) return;
  console.log('▸ logo: generating…');
  const raw = join(RAW_DIR, 'logo.png');
  codexImage(
    'A minimal square app icon: a single warm steaming coffee cup whose ' +
      'rising steam curls into a stylized orange MapleStory maple leaf. ' +
      'Centered, flat cozy lo-fi illustration, soft cream and amber ' +
      'palette, calm negative space, gentle and friendly.',
    raw,
  );
  await sharp(raw).resize(512, 512, { fit: 'cover' }).png().toFile(logo);
  await sharp(raw)
    .resize(64, 64, { fit: 'cover' })
    .png()
    .toFile(join(ROOT, 'public', 'favicon.png'));
  console.log('✓ logo: done');
}

async function main() {
  const scenes = SCENES.filter((s) => !ONLY || ONLY.includes(s.id));
  for (const scene of scenes) {
    try {
      await generateScene(scene);
    } catch (err) {
      console.error(`✗ ${scene.id}: ${(err as Error).message}`);
    }
  }
  if (!ONLY) {
    try {
      await generateLogo();
    } catch (err) {
      console.error(`✗ logo: ${(err as Error).message}`);
    }
  }
  const have = SCENES.filter((s) =>
    existsSync(join(OUT_DIR, `${s.id}.webp`)),
  ).map((s) => s.id);
  writeFileSync(
    join(OUT_DIR, 'manifest.json'),
    JSON.stringify({ generated: have }, null, 2),
  );
  console.log(`\nManifest: ${have.length}/${SCENES.length} scenes ready`);
}

main();
