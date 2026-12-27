'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readSettings, writeSettings, DEFAULTS } = require('../lib/settings');

function tempFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ankey-settings-'));
  return { dir, file: path.join(dir, 'settings.json') };
}

test('a missing settings file gives the defaults', () => {
  const { dir, file } = tempFile();
  try {
    assert.equal(readSettings(file).autoUpdate, true);
    assert.deepEqual(readSettings(file), DEFAULTS);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a broken settings file gives the defaults', () => {
  const { dir, file } = tempFile();
  try {
    fs.writeFileSync(file, '{ not json', 'utf8');
    assert.deepEqual(readSettings(file), DEFAULTS);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('saves and reads the auto-update setting', () => {
  const { dir, file } = tempFile();
  try {
    assert.deepEqual(writeSettings(file, { autoUpdate: false }), { autoUpdate: false });
    assert.deepEqual(readSettings(file), { autoUpdate: false });
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { autoUpdate: false });
    writeSettings(file, { autoUpdate: true });
    assert.deepEqual(readSettings(file), { autoUpdate: true });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('bad values fall back to the defaults and unknown keys are dropped', () => {
  const { dir, file } = tempFile();
  try {
    const saved = writeSettings(file, { autoUpdate: 'no', extra: 1 });
    assert.deepEqual(saved, { autoUpdate: true });
    fs.writeFileSync(file, JSON.stringify({ autoUpdate: 5, other: 'x' }), 'utf8');
    assert.deepEqual(readSettings(file), DEFAULTS);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
