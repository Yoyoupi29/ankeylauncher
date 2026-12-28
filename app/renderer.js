'use strict';

const ICONS = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.3v13.4c0 .8.9 1.3 1.6.8l10.2-6.7c.6-.4.6-1.2 0-1.6L9.6 4.5C8.9 4 8 4.5 8 5.3z"/></svg>',
  folder:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.2c0-1 .8-1.7 1.7-1.7h4l2 2.2h7.6c1 0 1.7.8 1.7 1.7v7.4c0 1-.8 1.7-1.7 1.7H5.2c-1 0-1.7-.8-1.7-1.7V7.2z"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7M6.5 7l.8 11.3c.1.9.8 1.7 1.8 1.7h5.8c1 0 1.7-.8 1.8-1.7L17.5 7M10 11v5M14 11v5"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.2 12.4l2.5 2.5 5.2-5.3"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.2"/></svg>',
};

const PALETTES = [
  [[139, 92, 246], [34, 211, 238]],
  [[236, 72, 153], [249, 115, 22]],
  [[16, 185, 129], [132, 204, 22]],
  [[59, 130, 246], [139, 92, 246]],
  [[245, 158, 11], [239, 68, 68]],
  [[6, 182, 212], [59, 130, 246]],
  [[168, 85, 247], [236, 72, 153]],
  [[20, 184, 166], [6, 182, 212]],
  [[99, 102, 241], [236, 72, 153]],
  [[234, 88, 12], [245, 158, 11]],
];

/* Demo data for a plain browser preview (no Electron). */
function createMockApi() {
  let lib = [
    { name: 'Hades', folder: 'D:\\Games\\Hades', exe: 'D:\\Games\\Hades\\Hades.exe', exists: true, icon: null },
    { name: 'Hollow Knight', folder: 'D:\\Games\\Hollow Knight', exe: 'D:\\Games\\Hollow Knight\\hollow_knight.exe', exists: true, icon: null },
    { name: 'Celeste', folder: 'D:\\Games\\Celeste', exe: 'D:\\Games\\Celeste\\Celeste.exe', exists: true, icon: null },
    { name: 'Stardew Valley', folder: 'D:\\Games\\Stardew Valley', exe: 'D:\\Games\\Stardew Valley\\Stardew Valley.exe', exists: true, icon: null },
    { name: 'Factorio', folder: 'D:\\Games\\Factorio', exe: 'D:\\Games\\Factorio\\bin\\x64\\Factorio.exe', exists: true, icon: null },
    { name: 'Blender 4.2', folder: 'C:\\Program Files\\Blender Foundation\\Blender 4.2', exe: 'C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe', exists: true, icon: null },
  ];
  const clone = (list) => list.map((e) => ({ ...e }));
  let settings = { autoUpdate: true };
  let update = { state: 'idle', version: null, percent: 0, message: '', current: '0.3.0', packaged: false };
  let updateListener = null;
  const timers = [];
  const emit = (next) => {
    update = { ...update, ...next };
    if (updateListener) updateListener({ ...update });
  };
  function simulateCheck() {
    timers.forEach(clearTimeout);
    timers.length = 0;
    emit({ state: 'checking', percent: 0, message: '' });
    timers.push(
      setTimeout(() => {
        emit({ state: 'downloading', version: '0.3.1', percent: 0 });
        [18, 41, 67, 92].forEach((percent, i) => {
          timers.push(
            setTimeout(() => emit({ state: 'downloading', version: '0.3.1', percent }), 500 + i * 350),
          );
        });
        timers.push(setTimeout(() => emit({ state: 'downloaded', version: '0.3.1', percent: 100 }), 2100));
      }, 500),
    );
  }
  return {
    platform: 'win32',
    load: async () => clone(lib),
    pickFolder: async () => ({
      folder: 'D:\\Games\\Terraria',
      exes: [
        { exe: 'D:\\Games\\Terraria\\Terraria.exe', file: 'Terraria.exe', rel: 'Terraria.exe', name: 'Terraria' },
        { exe: 'D:\\Games\\Terraria\\Server\\TerrariaServer.exe', file: 'TerrariaServer.exe', rel: 'Server\\TerrariaServer.exe', name: 'TerrariaServer' },
      ],
    }),
    add: async (entry) => {
      lib = [...lib, { ...entry, exists: true, icon: null }];
      return clone(lib);
    },
    remove: async (exe) => {
      lib = lib.filter((e) => e.exe !== exe);
      return clone(lib);
    },
    launch: async () => ({ ok: true }),
    openFolder: async () => '',
    getLinks: async () => [
      { label: 'Steam', url: 'https://store.steampowered.com/' },
      { label: 'Epic Games Store', url: 'https://store.epicgames.com/' },
    ],
    openLink: async () => '',
    getSettings: async () => ({ settings: { ...settings }, version: '0.3.0' }),
    setAutoUpdate: async (enabled) => {
      settings = { ...settings, autoUpdate: Boolean(enabled) };
      if (settings.autoUpdate) simulateCheck();
      return { settings: { ...settings }, status: { ...update } };
    },
    updateStatus: async () => ({ ...update }),
    onUpdateStatus: (callback) => {
      updateListener = callback;
      return () => {
        updateListener = null;
      };
    },
    checkForUpdates: async () => {
      simulateCheck();
      return { ...update };
    },
    installUpdate: async () => update.state === 'downloaded',
  };
}

const api = window.launcher ?? createMockApi();

const gridEl = document.getElementById('grid');
const emptyEl = document.getElementById('empty');
const subtitleEl = document.getElementById('subtitle');
const searchEl = document.getElementById('search');
const addBtn = document.getElementById('addBtn');
const emptyAddBtn = document.getElementById('emptyAddBtn');
const overlayEl = document.getElementById('overlay');
const modalTitleEl = document.getElementById('modalTitle');
const modalFolderEl = document.getElementById('modalFolder');
const modalBodyEl = document.getElementById('modalBody');
const confirmBtn = document.getElementById('confirmBtn');
const cancelBtn = document.getElementById('cancelBtn');
const modalCloseBtn = document.getElementById('modalClose');
const toastEl = document.getElementById('toast');
const settingsBtn = document.getElementById('settingsBtn');
const settingsOverlayEl = document.getElementById('settingsOverlay');
const settingsCloseBtn = document.getElementById('settingsClose');
const settingsVersionEl = document.getElementById('settingsVersion');
const autoUpdateToggle = document.getElementById('autoUpdateToggle');
const updateStatusEl = document.getElementById('updateStatus');
const updateProgressEl = document.getElementById('updateProgress');
const updateBarEl = document.getElementById('updateBar');
const checkUpdateBtn = document.getElementById('checkUpdateBtn');
const installUpdateBtn = document.getElementById('installUpdateBtn');
const downloadsEl = document.getElementById('downloads');
const linkButtonsEl = document.getElementById('linkButtons');
const LINK_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 13v5.2c0 .9-.8 1.8-1.8 1.8H5.8C4.8 20 4 19.1 4 18.2V7.8C4 6.9 4.8 6 5.8 6H11"/></svg>';

let entries = [];
let modal = null;
let search = '';
let toastTimer = null;
let settings = { autoUpdate: true };
let update = { state: 'idle', version: null, percent: 0, message: '' };
let appVersion = '';
let settingsOpen = false;

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function errorText(err) {
  const msg = err?.message || String(err);
  const mark = msg.lastIndexOf('Error: ');
  return mark >= 0 ? msg.slice(mark + 7) : msg;
}

function paletteFor(name) {
  let hash = 0;
  for (const ch of String(name)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return PALETTES[hash % PALETTES.length];
}

function toast(text, kind = 'ok') {
  toastEl.innerHTML = `${kind === 'error' ? ICONS.warn : ICONS.check}<span>${esc(text)}</span>`;
  toastEl.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.className = 'toast';
  }, 2800);
}

/* ---------- library view ---------- */

function cardHtml(entry, index) {
  const [c1, c2] = paletteFor(entry.name);
  const letter = (String(entry.name).trim()[0] || '?').toUpperCase();
  const art = entry.icon
    ? `<img class="icon" src="${esc(entry.icon)}" alt="">`
    : `<div class="letter">${esc(letter)}</div>`;
  const badge = entry.exists ? '' : '<span class="badge">Missing</span>';
  return `
    <article class="card${entry.exists ? '' : ' is-missing'}" style="--c1:${c1.join(', ')};--c2:${c2.join(', ')}" data-index="${index}">
      <div class="cover">${badge}${art}</div>
      <div class="body">
        <h3 class="name" title="${esc(entry.name)}">${esc(entry.name)}</h3>
        <p class="path" title="${esc(entry.folder)}">${esc(entry.folder)}</p>
        <div class="actions">
          <button class="play" data-action="play"${entry.exists ? '' : ' disabled'}>${ICONS.play}<span>Play</span></button>
          <button class="icon-btn" data-action="folder" title="Open folder" aria-label="Open folder">${ICONS.folder}</button>
          <button class="icon-btn danger" data-action="remove" title="Remove from library" aria-label="Remove from library">${ICONS.trash}</button>
        </div>
      </div>
    </article>`;
}

function render() {
  const query = search.trim().toLowerCase();
  const shown = entries
    .map((entry, index) => ({ entry, index }))
    .filter(
      ({ entry }) =>
        !query ||
        entry.name.toLowerCase().includes(query) ||
        (entry.folder || '').toLowerCase().includes(query),
    );

  const isEmpty = entries.length === 0;
  emptyEl.classList.toggle('hidden', !isEmpty);
  subtitleEl.textContent = isEmpty
    ? 'Nothing here yet'
    : `${entries.length} ${entries.length === 1 ? 'game' : 'games'}`;

  if (isEmpty) {
    gridEl.innerHTML = '';
    return;
  }
  if (shown.length === 0) {
    gridEl.innerHTML = `<p class="no-results">No games match “${esc(search.trim())}”.</p>`;
    return;
  }
  gridEl.innerHTML = shown.map(({ entry, index }) => cardHtml(entry, index)).join('');
}

async function launchEntry(entry, button) {
  if (!entry.exists) return;
  if (button) {
    button.disabled = true;
    const label = button.querySelector('span');
    if (label) label.textContent = 'Starting...';
  }
  let result;
  try {
    result = await api.launch(entry.exe);
  } catch (err) {
    result = { ok: false, error: errorText(err) };
  }
  if (result?.ok) {
    toast(`Started ${entry.name}`);
    if (button) {
      setTimeout(() => {
        if (!document.body.contains(button)) return;
        button.disabled = false;
        const label = button.querySelector('span');
        if (label) label.textContent = 'Play';
      }, 1100);
    }
    return;
  }
  toast(result?.error || 'Could not start it.', 'error');
  try {
    entries = await api.load();
  } catch {
    // Keep the current list if it cannot be reloaded.
  }
  render();
}

async function removeEntry(entry) {
  try {
    entries = await api.remove(entry.exe);
    render();
    toast(`Removed ${entry.name}`);
  } catch (err) {
    toast(errorText(err), 'error');
  }
}

async function openFolder(entry) {
  try {
    const problem = await api.openFolder(entry.folder);
    if (problem) toast(problem, 'error');
  } catch (err) {
    toast(errorText(err), 'error');
  }
}

/* ---------- add flow ---------- */

async function startAdd() {
  try {
    const picked = await api.pickFolder();
    if (!picked) return;
    if (!picked.exes || picked.exes.length === 0) {
      modal = { mode: 'no-exes', folder: picked.folder };
    } else {
      modal = {
        mode: 'add',
        folder: picked.folder,
        exes: picked.exes,
        selected: 0,
        name: picked.exes[0].name,
      };
    }
    renderModal();
  } catch (err) {
    toast(errorText(err), 'error');
  }
}

function closeModal() {
  modal = null;
  overlayEl.classList.add('hidden');
  modalBodyEl.innerHTML = '';
}

function renderModal() {
  if (!modal) {
    closeModal();
    return;
  }
  overlayEl.classList.remove('hidden');
  modalFolderEl.textContent = modal.folder;

  if (modal.mode === 'no-exes') {
    modalTitleEl.textContent = 'No .exe files found';
    modalBodyEl.innerHTML =
      '<div class="notice">This folder has no .exe file, and none in its subfolders. Pick the folder that holds the game\'s .exe file.</div>';
    confirmBtn.classList.add('hidden');
    cancelBtn.textContent = 'Close';
    return;
  }

  modalTitleEl.textContent = 'Add to library';
  cancelBtn.textContent = 'Cancel';
  confirmBtn.classList.remove('hidden');
  confirmBtn.disabled = false;
  modalBodyEl.innerHTML = `
    <p class="field-label">Pick the .exe file to launch</p>
    <div class="exe-list" role="listbox">
      ${modal.exes
        .map(
          (exe, i) => `
        <button class="exe-row${i === modal.selected ? ' selected' : ''}" data-exe-index="${i}" role="option" aria-selected="${i === modal.selected}">
          <span class="radio"></span>
          <span class="exe-text">
            <span class="exe-file">${esc(exe.file)}</span>
            <span class="exe-rel">${esc(exe.rel)}</span>
          </span>
        </button>`,
        )
        .join('')}
    </div>
    <label class="field-label" for="nameInput">Name in the launcher</label>
    <input id="nameInput" class="text-input" type="text" maxlength="60" spellcheck="false" placeholder="Name in the launcher" value="${esc(modal.name)}">
  `;

  modalBodyEl.querySelectorAll('.exe-row').forEach((row) => {
    row.addEventListener('click', () => {
      if (!modal) return;
      modal.selected = Number(row.dataset.exeIndex);
      modal.name = modal.exes[modal.selected].name;
      renderModal();
    });
  });

  const input = modalBodyEl.querySelector('#nameInput');
  input.addEventListener('input', () => {
    if (modal) modal.name = input.value;
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') confirmAdd();
  });
}

async function confirmAdd() {
  if (!modal || modal.mode !== 'add') return;
  confirmBtn.disabled = true;
  const chosen = modal.exes[modal.selected];
  try {
    entries = await api.add({
      name: (modal.name || '').trim() || chosen.name,
      folder: modal.folder,
      exe: chosen.exe,
    });
    const added = entries[entries.length - 1];
    closeModal();
    search = '';
    searchEl.value = '';
    render();
    toast(`Added ${added?.name ?? chosen.name}`);
  } catch (err) {
    confirmBtn.disabled = false;
    toast(errorText(err), 'error');
  }
}

/* ---------- link buttons ---------- */

function renderLinks(links) {
  const list = Array.isArray(links) ? links : [];
  downloadsEl.classList.toggle('hidden', list.length === 0);
  linkButtonsEl.innerHTML = list
    .map(
      (link) =>
        `<button class="btn ghost link-btn" type="button" data-url="${esc(link.url)}" title="${esc(link.url)}">${LINK_ICON}<span>${esc(link.label)}</span></button>`,
    )
    .join('');
}

async function openLink(url) {
  try {
    const problem = await api.openLink(url);
    if (problem) toast(problem, 'error');
  } catch (err) {
    toast(errorText(err), 'error');
  }
}

/* ---------- settings and updates ---------- */

function updateText(status) {
  const version = status.current || appVersion;
  switch (status.state) {
    case 'checking':
      return 'Checking GitHub for a new version...';
    case 'downloading':
      return status.version
        ? `Downloading v${status.version}... ${status.percent ?? 0}%`
        : 'Downloading the new version...';
    case 'downloaded': {
      const extra = settings.autoUpdate ? ' It also installs by itself when you quit.' : '';
      return `Version v${status.version} is ready. Press "Restart and update" to install it now.${extra}`;
    }
    case 'latest':
      return `You have the newest version${version ? ` (v${version})` : ''}.`;
    case 'dev':
      return 'Updates work in the installed app only. This test version does not check GitHub.';
    case 'error':
      return status.message || 'Could not check for updates.';
    default:
      return 'Ankey Launcher checks GitHub Releases for a new version.';
  }
}

function updateKind(status) {
  if (status.state === 'error') return 'bad';
  if (status.state === 'downloaded' || status.state === 'latest') return 'good';
  if (status.state === 'checking' || status.state === 'downloading') return '';
  return 'muted';
}

function renderSettings() {
  const version = appVersion || update.current || '';
  settingsVersionEl.textContent = version ? `Ankey Launcher v${version}` : 'Ankey Launcher';
  autoUpdateToggle.setAttribute('aria-checked', String(Boolean(settings.autoUpdate)));

  updateStatusEl.textContent = updateText(update);
  updateStatusEl.className = `update-status ${updateKind(update)}`.trim();

  const downloading = update.state === 'downloading';
  updateProgressEl.classList.toggle('hidden', !downloading);
  updateBarEl.style.width = `${downloading ? update.percent || 0 : 0}%`;

  const busy = update.state === 'checking' || downloading;
  checkUpdateBtn.disabled = busy;
  checkUpdateBtn.textContent = update.state === 'checking' ? 'Checking...' : 'Check for updates';
  installUpdateBtn.classList.toggle('hidden', update.state !== 'downloaded');
  settingsBtn.classList.toggle('has-update', update.state === 'downloaded');
}

function applyUpdateStatus(status) {
  if (!status || typeof status !== 'object') return;
  const before = update.state;
  update = status;
  if (status.state === 'downloaded' && before !== 'downloaded') {
    toast(`Update v${status.version} is ready. Open Settings to restart.`);
  }
  renderSettings();
}

function openSettings() {
  settingsOpen = true;
  settingsOverlayEl.classList.remove('hidden');
  renderSettings();
}

function closeSettings() {
  settingsOpen = false;
  settingsOverlayEl.classList.add('hidden');
}

async function toggleAutoUpdate() {
  const next = !settings.autoUpdate;
  autoUpdateToggle.disabled = true;
  try {
    const result = await api.setAutoUpdate(next);
    if (result?.settings) settings = result.settings;
    toast(next ? 'Automatic updates are on' : 'Automatic updates are off');
    if (result?.status) applyUpdateStatus(result.status);
  } catch (err) {
    toast(errorText(err), 'error');
  }
  autoUpdateToggle.disabled = false;
  renderSettings();
}

async function checkForUpdates() {
  checkUpdateBtn.disabled = true;
  checkUpdateBtn.textContent = 'Checking...';
  try {
    const status = await api.checkForUpdates();
    if (status) applyUpdateStatus(status);
  } catch (err) {
    toast(errorText(err), 'error');
  }
  renderSettings();
}

async function installUpdate() {
  installUpdateBtn.disabled = true;
  try {
    const started = await api.installUpdate();
    if (started) {
      toast('Installing the update...');
    } else {
      installUpdateBtn.disabled = false;
      toast('The update is not ready yet.', 'error');
    }
  } catch (err) {
    installUpdateBtn.disabled = false;
    toast(errorText(err), 'error');
  }
}

/* ---------- events ---------- */

gridEl.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const card = button.closest('.card');
  const entry = entries[Number(card?.dataset.index)];
  if (!entry) return;
  const action = button.dataset.action;
  if (action === 'play') launchEntry(entry, button);
  else if (action === 'folder') openFolder(entry);
  else if (action === 'remove') removeEntry(entry);
});

gridEl.addEventListener('dblclick', (event) => {
  if (event.target.closest('button')) return;
  const card = event.target.closest('.card');
  const entry = entries[Number(card?.dataset.index)];
  if (entry) launchEntry(entry, null);
});

searchEl.addEventListener('input', () => {
  search = searchEl.value;
  render();
});

addBtn.addEventListener('click', startAdd);
emptyAddBtn.addEventListener('click', startAdd);
confirmBtn.addEventListener('click', confirmAdd);
cancelBtn.addEventListener('click', closeModal);
modalCloseBtn.addEventListener('click', closeModal);
overlayEl.addEventListener('click', (event) => {
  if (event.target === overlayEl) closeModal();
});
settingsBtn.addEventListener('click', openSettings);
settingsCloseBtn.addEventListener('click', closeSettings);
settingsOverlayEl.addEventListener('click', (event) => {
  if (event.target === settingsOverlayEl) closeSettings();
});
autoUpdateToggle.addEventListener('click', toggleAutoUpdate);
checkUpdateBtn.addEventListener('click', checkForUpdates);
installUpdateBtn.addEventListener('click', installUpdate);
linkButtonsEl.addEventListener('click', (event) => {
  const button = event.target.closest('[data-url]');
  if (button) openLink(button.dataset.url);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (modal) closeModal();
  else if (settingsOpen) closeSettings();
});

window.addEventListener('error', (event) => {
  toast(event.message || 'Something went wrong.', 'error');
});

async function init() {
  if (api.platform) document.documentElement.dataset.platform = api.platform;
  if (api.onUpdateStatus) api.onUpdateStatus(applyUpdateStatus);
  try {
    renderLinks(await api.getLinks());
  } catch {
    renderLinks([]);
  }
  try {
    const info = await api.getSettings();
    if (info?.settings) settings = info.settings;
    if (info?.version) appVersion = info.version;
  } catch {
    // Keep the defaults.
  }
  try {
    const status = await api.updateStatus();
    if (status) update = status;
  } catch {
    // Keep the idle status.
  }
  renderSettings();
  try {
    entries = await api.load();
  } catch (err) {
    entries = [];
    toast(errorText(err), 'error');
  }
  render();
}

init();
