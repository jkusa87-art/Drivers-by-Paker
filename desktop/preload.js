'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const inv = (ch) => (...a) => ipcRenderer.invoke(ch, ...a);
contextBridge.exposeInMainWorld('paker', {
  scan: inv('scan'), rescan: inv('rescan'), search: inv('search'), install: inv('install'), history: inv('history'), undo: inv('undo'),
  packPlan: inv('pack:plan'), packCreate: inv('pack:create'), packPick: inv('pack:pick'), packInstall: inv('pack:install'),
  guardStatus: inv('guard:status'), guardPolicy: inv('guard:policy'), guardHide: inv('guard:hide'), check: inv('check'), catalog: inv('catalog:search'),
  open: inv('open'), copy: inv('copy'), folder: inv('folder'), restart: inv('restart'),
  feedbackShot: inv('feedback:shot'), feedbackSend: inv('feedback:send'), on: (cb) => ipcRenderer.on('event', (_e, m) => cb(m))
});
