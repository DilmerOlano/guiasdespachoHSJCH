const { guiasService } = require("../services/guias.service");

function registerGuiasHandlers({ ipcMain, shell }) {
  ipcMain.handle("guias:listar", async (_, filters) => guiasService.listar(filters));
  ipcMain.handle("guias:siguiente-numero", async () => guiasService.siguienteNumero());
  ipcMain.handle("guias:obtener", async (_, id) => guiasService.obtener(id));
  ipcMain.handle("guias:crear", async (_, payload) => guiasService.crear(payload));
  ipcMain.handle("guias:actualizar", async (_, payload) => guiasService.actualizar(payload));
  ipcMain.handle("guias:imprimir", async (_, id) => guiasService.imprimir(id, shell));
  ipcMain.handle("guias:entregar", async (_, id) => guiasService.entregar(id));
  ipcMain.handle("guias:anular", async (_, payload) => guiasService.anular(payload));
  ipcMain.handle("guias:eliminar", async (_, id) => guiasService.eliminar(id));
  ipcMain.handle("guias:items", async (_, guiaId) => guiasService.items(guiaId));
}

module.exports = { registerGuiasHandlers };
