'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  platform: process.platform,
  load: () => ipcRenderer.invoke('library:load'),
  pickFolder: () => ipcRenderer.invoke('dialog:pick-folder'),
  add: (entry) => ipcRenderer.invoke('library:add', entry),
  remove: (exe) => ipcRenderer.invoke('library:remove', exe),
  launch: (exe) => ipcRenderer.invoke('app:launch', exe),
  openFolder: (folder) => ipcRenderer.invoke('app:open-folder', folder),
  getLinks: () => ipcRenderer.invoke('links:get'),
  openLink: (url) => ipcRenderer.invoke('app:open-link', url),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setAutoUpdate: (enabled) => ipcRenderer.invoke('settings:set-auto-update', enabled),
  updateStatus: () => ipcRenderer.invoke('update:status'),
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateStatus: (callback) => {
    const listener = (_event, status) => callback(status);
    ipcRenderer.on('update:status', listener);
    return () => ipcRenderer.removeListener('update:status', listener);
  },
});
