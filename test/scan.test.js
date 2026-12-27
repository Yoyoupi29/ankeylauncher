'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { scanExes, defaultName } = require('../lib/scan');

function makeTree(build) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ankey-scan-'));
  build(root);
  return root;
}

test('finds .exe files, top level first and hidden folders skipped', () => {
  const root = makeTree((dir) => {
    fs.mkdirSync(path.join(dir, 'bin', 'x64'), { recursive: true });
    fs.mkdirSync(path.join(dir, '.hidden'));
    fs.writeFileSync(path.join(dir, 'game.exe'), '');
    fs.writeFileSync(path.join(dir, 'TOOL.EXE'), '');
    fs.writeFileSync(path.join(dir, 'readme.txt'), '');
    fs.writeFileSync(path.join(dir, 'bin', 'x64', 'game.exe'), '');
    fs.writeFileSync(path.join(dir, '.hidden', 'secret.exe'), '');
    fs.writeFileSync(path.join(dir, 'notes.exe.bak'), '');
  });
  try {
    const rel = scanExes(root).map((p) => path.relative(root, p));
    assert.deepEqual(rel, [
      'TOOL.EXE',
      'game.exe',
      path.join('bin', 'x64', 'game.exe'),
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a folder with no .exe files gives an empty list', () => {
  const root = makeTree((dir) => {
    fs.writeFileSync(path.join(dir, 'readme.txt'), '');
  });
  try {
    assert.deepEqual(scanExes(root), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('default name is the file name without .exe', () => {
  assert.equal(defaultName(path.join('games', 'Hades', 'Hades.exe')), 'Hades');
  assert.equal(defaultName('game.exe'), 'game');
  assert.equal(defaultName(''), 'App');
});
