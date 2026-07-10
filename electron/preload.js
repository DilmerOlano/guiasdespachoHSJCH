const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  auth: {
    login: (payload) => ipcRenderer.invoke("auth:login", payload),
    logout: () => ipcRenderer.invoke("auth:logout"),
    checkSession: () => ipcRenderer.invoke("auth:check-session"),
    changePassword: (payload) => ipcRenderer.invoke("auth:change-password", payload)
  },
  guias: {
    listar: (filters) => ipcRenderer.invoke("guias:listar", filters),
    siguienteNumero: () => ipcRenderer.invoke("guias:siguiente-numero"),
    obtener: (id) => ipcRenderer.invoke("guias:obtener", id),
    crear: (payload) => ipcRenderer.invoke("guias:crear", payload),
    actualizar: (payload) => ipcRenderer.invoke("guias:actualizar", payload),
    imprimir: (id) => ipcRenderer.invoke("guias:imprimir", id),
    entregar: (id) => ipcRenderer.invoke("guias:entregar", id),
    anular: (payload) => ipcRenderer.invoke("guias:anular", payload),
    eliminar: (id) => ipcRenderer.invoke("guias:eliminar", id),
    items: (guiaId) => ipcRenderer.invoke("guias:items", guiaId)
  },
  origenes: {
    listar: (filters) => ipcRenderer.invoke("origenes:listar", filters),
    obtener: (id) => ipcRenderer.invoke("origenes:obtener", id),
    crear: (payload) => ipcRenderer.invoke("origenes:crear", payload),
    actualizar: (payload) => ipcRenderer.invoke("origenes:actualizar", payload),
    toggle: (id) => ipcRenderer.invoke("origenes:toggle", id),
    eliminar: (id) => ipcRenderer.invoke("origenes:eliminar", id)
  },
  destinos: {
    listar: (filters) => ipcRenderer.invoke("destinos:listar", filters),
    obtener: (id) => ipcRenderer.invoke("destinos:obtener", id),
    crear: (payload) => ipcRenderer.invoke("destinos:crear", payload),
    actualizar: (payload) => ipcRenderer.invoke("destinos:actualizar", payload),
    toggle: (id) => ipcRenderer.invoke("destinos:toggle", id),
    eliminar: (id) => ipcRenderer.invoke("destinos:eliminar", id)
  },
  usuarios: {
    listar: () => ipcRenderer.invoke("usuarios:listar"),
    obtener: (id) => ipcRenderer.invoke("usuarios:obtener", id),
    crear: (payload) => ipcRenderer.invoke("usuarios:crear", payload),
    actualizar: (payload) => ipcRenderer.invoke("usuarios:actualizar", payload),
    toggle: (id) => ipcRenderer.invoke("usuarios:toggle", id),
    eliminar: (id) => ipcRenderer.invoke("usuarios:eliminar", id)
  },
  reportes: {
    dashboard: (filters) => ipcRenderer.invoke("reportes:dashboard", filters),
    exportarExcel: (filters) => ipcRenderer.invoke("reportes:exportar-excel", filters),
    exportarPdf: (filters) => ipcRenderer.invoke("reportes:exportar-pdf", filters)
  },
  auditoria: {
    listar: (filters) => ipcRenderer.invoke("auditoria:listar", filters)
  },
  app: {
    version: () => ipcRenderer.invoke("app:version"),
    info: () => ipcRenderer.invoke("app:info"),
    backupDb: () => ipcRenderer.invoke("app:backup-db"),
    listBackups: () => ipcRenderer.invoke("app:list-backups"),
    openFile: (filePath) => ipcRenderer.invoke("app:open-file", filePath),
    openLocation: (locationKey) => ipcRenderer.invoke("app:open-location", locationKey),
    openBackup: (backupName) => ipcRenderer.invoke("app:open-backup", backupName)
  }
});
