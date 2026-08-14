const { contextBridge, ipcRenderer } = require("electron");

// Puente seguro (contextIsolation activo) entre el proceso principal de
// Electron y el HTML de la app. Expone una sola función: iniciar el login
// de Google en el navegador del sistema y esperar el resultado.
contextBridge.exposeInMainWorld("electronAPI", {
  isElectron: true,
  signInWithGoogleSystemBrowser: () => ipcRenderer.invoke("google-signin-system-browser"),
});