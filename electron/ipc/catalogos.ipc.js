const { catalogosService } = require("../services/catalogos.service");

function registerCatalogosHandlers({ ipcMain }) {
  ipcMain.handle("origenes:listar", async (_, filters) => catalogosService.listarOrigenes(filters));
  ipcMain.handle("origenes:obtener", async (_, id) => catalogosService.obtenerOrigen(id));
  ipcMain.handle("origenes:crear", async (_, payload) => catalogosService.crearOrigen(payload));
  ipcMain.handle("origenes:actualizar", async (_, payload) => catalogosService.actualizarOrigen(payload));
  ipcMain.handle("origenes:toggle", async (_, id) => catalogosService.toggleOrigen(id));
  ipcMain.handle("origenes:eliminar", async (_, id) => catalogosService.eliminarOrigen(id));

  ipcMain.handle("destinos:listar", async (_, filters) => catalogosService.listarDestinos(filters));
  ipcMain.handle("destinos:obtener", async (_, id) => catalogosService.obtenerDestino(id));
  ipcMain.handle("destinos:crear", async (_, payload) => catalogosService.crearDestino(payload));
  ipcMain.handle("destinos:actualizar", async (_, payload) => catalogosService.actualizarDestino(payload));
  ipcMain.handle("destinos:toggle", async (_, id) => catalogosService.toggleDestino(id));
  ipcMain.handle("destinos:eliminar", async (_, id) => catalogosService.eliminarDestino(id));
}

module.exports = { registerCatalogosHandlers };
