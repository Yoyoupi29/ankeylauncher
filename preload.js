'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  load: () => ipcRenderer.invoke('library:load'),
  pickFolder: () => ipcRenderer.invoke('dialog:pick-folder'),
  add: (entry) => ipcRenderer.invoke('library:add', entry),
  remove: (exe) => ipcRenderer.invoke('library:remove', exe),
  launch: (exe) => ipcRenderer.invoke('app:launch', exe),
  openFolder: (folder) => ipcRenderer.invoke('app:open-folder', folder),
});
