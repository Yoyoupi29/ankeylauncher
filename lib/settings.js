'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULTS = Object.freeze({ autoUpdate: true });

/** Keep only known keys with the right type. Everything else gets the default. */
function clean(data) {
  const out = { ...DEFAULTS };
  if (data && typeof data === 'object' && typeof data.autoUpdate === 'boolean') {
    out.autoUpdate = data.autoUpdate;
  }
  return out;
}

/** Read settings from disk. A missing or broken file gives the defaults. */
function readSettings(file) {
  try {
    return clean(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return clean(null);
  }
}

/** Save settings to disk and return what was saved. */
function writeSettings(file, settings) {
  const data = clean(settings);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  return data;
}

module.exports = { DEFAULTS, readSettings, writeSettings };
