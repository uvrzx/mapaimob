const { contextBridge, ipcRenderer } = require('electron');

// só estes comandos: a tela não enxerga o disco nem o Node
contextBridge.exposeInMainWorld('mapaDesktop', {
  carregar: () => ipcRenderer.invoke('carregar'),
  gravar: (mudanca) => ipcRenderer.invoke('gravar', mudanca),
  gravarFoto: (tipo, bytes) => ipcRenderer.invoke('gravarFoto', tipo, bytes),
  info: () => ipcRenderer.invoke('info'),
  abrirPasta: () => ipcRenderer.invoke('abrirPasta'),
});
