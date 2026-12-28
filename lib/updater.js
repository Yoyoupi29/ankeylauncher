'use strict';

const { autoUpdater } = require('electron-updater');

/** Turn an updater error into one short line for the settings screen. */
function friendlyError(error) {
  const raw = String(error?.message || error || '');
  if (/net::|ENOTFOUND|ETIMEDOUT|ECONN|EAI_AGAIN|internet|socket hang up/i.test(raw)) {
    return 'No connection to GitHub. Check your internet and try again.';
  }
  if (/404|ERR_UPDATER_LATEST_VERSION_NOT_FOUND|Cannot find channel/i.test(raw)) {
    return 'The newest release has no update file yet. Try again later.';
  }
  const line = (raw.split('\n').find((text) => text.trim()) || '').trim();
  return line.slice(0, 180) || 'The update failed.';
}

/**
 * Auto-update through the GitHub Releases page (repo in build.publish).
 * The release needs the installer and `latest.yml` (electron-builder makes it).
 */
function createUpdater({ app, send }) {
  let status = { state: 'idle', version: null, percent: 0, message: '' };
  let busy = false;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  function getStatus() {
    return { ...status, current: app.getVersion(), packaged: app.isPackaged };
  }

  function setStatus(next) {
    status = { state: 'idle', version: null, percent: 0, message: '', ...next };
    send('update:status', getStatus());
  }

  autoUpdater.on('checking-for-update', () => setStatus({ state: 'checking' }));
  autoUpdater.on('update-available', (info) =>
    setStatus({ state: 'downloading', version: info?.version ?? null }),
  );
  autoUpdater.on('download-progress', (progress) => {
    if (status.state !== 'downloading') return;
    const percent = Math.min(100, Math.max(0, Math.round(progress?.percent || 0)));
    setStatus({ state: 'downloading', version: status.version, percent });
  });
  autoUpdater.on('update-downloaded', (info) =>
    setStatus({ state: 'downloaded', version: info?.version ?? status.version }),
  );
  autoUpdater.on('update-not-available', (info) =>
    setStatus({ state: 'latest', version: info?.version ?? app.getVersion() }),
  );
  autoUpdater.on('error', (error) => setStatus({ state: 'error', message: friendlyError(error) }));

  /** Ask GitHub for the newest release. A newer release downloads by itself. */
  async function check() {
    if (!app.isPackaged) {
      setStatus({ state: 'dev' });
      return getStatus();
    }
    if (busy || ['checking', 'downloading', 'downloaded'].includes(status.state)) {
      return getStatus();
    }
    busy = true;
    try {
      await autoUpdater.checkForUpdates();
    } catch (error) {
      setStatus({ state: 'error', message: friendlyError(error) });
    } finally {
      busy = false;
    }
    return getStatus();
  }

  /** Close the app, install the downloaded release without questions, and open it again. */
  function install() {
    if (status.state !== 'downloaded') return false;
    setImmediate(() => autoUpdater.quitAndInstall(true, true));
    return true;
  }

  /** A downloaded release installs on quit only when automatic updates are on. */
  function applySettings(settings) {
    autoUpdater.autoInstallOnAppQuit = Boolean(settings?.autoUpdate);
  }

  return { check, install, applySettings, getStatus };
}

module.exports = { createUpdater, friendlyError };
