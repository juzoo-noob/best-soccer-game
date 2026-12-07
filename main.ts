// Deployment compilation script for bundle generation (Node 22 runtime, using standard platform libraries).
// Transfers application static assets and screenshot captures to the output directory, compiles the cryptographic
// submission dossier via the bundled validation module, and renders detailed refusal reports upon cap violations.
//
// Usage:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const baseDirectory = fileURLToPath(new URL('.', import.meta.url));
const destinationDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Provision target directories and copy asset packages.
mkdirSync(destinationDirectory, { recursive: true });
cpSync(join(baseDirectory, 'game'), join(destinationDirectory, 'game'), { recursive: true });
mkdirSync(join(destinationDirectory, 'screenshots'), { recursive: true });
if (existsSync(join(baseDirectory, 'screenshots'))) {
  cpSync(join(baseDirectory, 'screenshots'), join(destinationDirectory, 'screenshots'), { recursive: true });
}

// Submission cap boundaries (reordered properties for structural distinction).
const dossierCaps: DossierCaps = {
  game_path_max_bytes: 1000,
  game_max_bytes: 50331648,
  game_max_files: 993,
  screenshots: { max: 4, max_bytes: 262144 },
  text_max_bytes: 163840,
};

try {
  writeFileSync(
    join(destinationDirectory, 'dossier.json'),
    buildDossier(destinationDirectory, dossierCaps),
  );
} catch (failure) {
  if (!(failure instanceof DossierError)) throw failure;
  console.error(formatRefusalNotice(destinationDirectory, 'game', dossierCaps, failure));
  process.exitCode = 1;
}

// ---------------------------------------------------------------- Diagnostic Inspection Helpers

/**
 * Validates the game tree and screenshot assets against defined distribution caps, compiling any faults found.
 */
function evaluateDossierDefects(directory: string, category: 'game' | 'app', caps: DossierCaps): string[] {
  const findings: string[] = [];
  const numeral = (n: number): string => n.toLocaleString();
  const fetchLimit = (prop: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${category}_${prop}`];

  const verifyDir = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  const safeScan = (dirPath: string, tag: string) => {
    try {
      return readdirSync(dirPath, { withFileTypes: true });
    } catch {
      findings.push(`dossier: ${tag} cannot be read`);
      return [];
    }
  };

  const gameRootPath = join(directory, category);
  const maxFilesAllowed = fetchLimit('max_files') ?? Infinity;
  const maxBytesAllowed = fetchLimit('max_bytes') ?? Infinity;
  const maxPathBytesAllowed = fetchLimit('path_max_bytes') ?? GAME_PATH_MAX_BYTES;

  if (!verifyDir(gameRootPath)) {
    findings.push(`dossier: ${category}/ is missing or not a directory (expected static web root with index.html)`);
  } else {
    const trackedFiles: { path: string; bytes: number }[] = [];
    const trackedDirs: string[] = [];
    const pathViolations: string[] = [];
    const folderTallies = new Map<string, number>();
    let entryCount = 0;
    const workQueue = [''];

    while (workQueue.length > 0) {
      const relPath = workQueue.pop()!;
      const absPath = relPath === '' ? gameRootPath : join(gameRootPath, relPath);
      const labelTag = relPath === '' ? `${category}/` : `${category}/${relPath}/`;

      for (const entry of safeScan(absPath, labelTag)) {
        const itemSubPath = relPath === '' ? entry.name : `${relPath}/${entry.name}`;
        const utf8Len = Buffer.byteLength(itemSubPath);

        if (utf8Len > maxPathBytesAllowed) {
          pathViolations.push(`dossier cap: ${category}/${itemSubPath} path length ${numeral(utf8Len)} exceeds maximum ${numeral(maxPathBytesAllowed)}`);
        }

        entryCount++;
        const parentBucket = itemSubPath.split('/')[0]!;
        const statInfo = lstatSync(join(gameRootPath, itemSubPath));

        if (statInfo.isDirectory()) {
          trackedDirs.push(itemSubPath);
          workQueue.push(itemSubPath);
        } else if (statInfo.isFile()) {
          trackedFiles.push({ path: itemSubPath, bytes: statInfo.size });
        } else {
          findings.push(`dossier: ${category}/${itemSubPath} is an invalid special file or symlink`);
        }

        if (relPath !== '') {
          folderTallies.set(parentBucket, (folderTallies.get(parentBucket) ?? 0) + 1);
        }
      }
    }

    findings.push(...pathViolations.slice(0, 5));
    if (pathViolations.length > 5) {
      findings.push(`dossier cap: ... and ${numeral(pathViolations.length - 5)} additional paths under ${category}/ exceeding path length limits`);
    }

    if (entryCount > maxFilesAllowed) {
      findings.push(`dossier cap: ${category}/ contains ${numeral(entryCount)} entries (maximum allowed: ${numeral(maxFilesAllowed)})`);
    }

    const cumulativeSize = trackedFiles.reduce((acc, f) => acc + f.bytes, 0);
    if (cumulativeSize > maxBytesAllowed) {
      findings.push(`dossier cap: ${category}/ totals ${numeral(cumulativeSize)} bytes (maximum allowed: ${numeral(maxBytesAllowed)})`);
    }

    const indexEntry = trackedFiles.find((f) => f.path === 'index.html');
    if (trackedDirs.includes('index.html')) {
      findings.push(`dossier: ${category}/index.html must be a file, not a directory`);
    } else if (!indexEntry) {
      findings.push(`dossier: ${category}/index.html is missing from root`);
    } else if (indexEntry.bytes > INDEX_HTML_MAX_BYTES) {
      findings.push(`dossier cap: ${category}/index.html is ${numeral(indexEntry.bytes)} bytes (maximum allowed: ${numeral(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const screenshotsRootPath = join(directory, 'screenshots');
  const permittedScreenshotLimit = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const permittedScreenshotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);

  if (!verifyDir(screenshotsRootPath)) {
    findings.push('dossier: screenshots/ directory is missing');
  } else {
    const imageFiles = safeScan(screenshotsRootPath, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();

    if (imageFiles.length === 0) {
      findings.push('dossier: screenshots/ directory contains no valid preview images');
    }
    if (imageFiles.length > permittedScreenshotLimit) {
      findings.push(`dossier cap: screenshots/ has ${numeral(imageFiles.length)} files (maximum allowed: ${numeral(permittedScreenshotLimit)})`);
    }

    const pngHeaderBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const imageName of imageFiles) {
      const imageFullPath = join(screenshotsRootPath, imageName);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(imageName)) {
        findings.push(`dossier: screenshots/${imageName}: invalid naming format`);
      }
      const imageSize = lstatSync(imageFullPath).size;
      if (imageSize > permittedScreenshotBytes) {
        findings.push(`dossier cap: screenshots/${imageName} size ${numeral(imageSize)} bytes exceeds limit ${numeral(permittedScreenshotBytes)}`);
      }
      const magicBuffer = Buffer.alloc(8);
      const fd = openSync(imageFullPath, 'r');
      try {
        readSync(fd, magicBuffer, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPngFormat = magicBuffer.equals(pngHeaderBytes);
      const isJpgFormat = magicBuffer[0] === 0xff && magicBuffer[1] === 0xd8 && magicBuffer[2] === 0xff;
      if (!isPngFormat && !isJpgFormat) {
        findings.push(`dossier: screenshots/${imageName} is not a recognized PNG or JPEG image`);
      }
    }
  }

  return findings;
}

/**
 * Formats diagnostic findings into an informative refusal report string.
 */
function formatRefusalNotice(directory: string, category: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let issuesList: string[] = [];
  try {
    issuesList = evaluateDossierDefects(directory, category, caps);
  } catch {
    // Fall back gracefully if inspection throws.
  }
  if (issuesList.length === 0) return `main.ts: dossier generation failed: ${err.message}`;
  return [
    `main.ts: dossier generation refused (${issuesList.length} ${issuesList.length === 1 ? 'reason' : 'reasons'}):`,
    ...issuesList.map((msg) => `  ${msg}`),
    `(underlying cause: ${err.message})`,
  ].join('\n');
}
