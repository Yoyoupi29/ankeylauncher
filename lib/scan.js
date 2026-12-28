'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MAX_DEPTH = 3;
const MAX_RESULTS = 500;

/** True if the file name ends with .exe (any letter case). */
function isExe(name) {
  return path.extname(name).toLowerCase() === '.exe';
}

/** The name shown before the user edits it: "Hades.exe" -> "Hades". */
function defaultName(exe) {
  const base = path.basename(exe, path.extname(exe)).trim();
  return base || 'App';
}

/**
 * Find .exe files in a folder and its subfolders.
 * Files near the top come first, so the main program is easy to spot.
 */
function scanExes(folder) {
  const out = [];
  walk(folder, 0, out);
  const depth = (p) => path.relative(folder, p).split(path.sep).length;
  out.sort(
    (a, b) =>
      depth(a) - depth(b) ||
      a.length - b.length ||
      (a < b ? -1 : a > b ? 1 : 0),
  );
  return out;
}

function walk(dir, level, out) {
  if (level > MAX_DEPTH || out.length >= MAX_RESULTS) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    if (out.length >= MAX_RESULTS) return;
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, level + 1, out);
    } else if (entry.isFile() && isExe(entry.name)) {
      out.push(full);
    }
  }
}

module.exports = { scanExes, defaultName, isExe };
