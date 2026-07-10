const { usuariosService } = require("../services/usuarios.service");

function registerUsuariosHandlers({ ipcMain }) {
  ipcMain.handle("usuarios:listar", async () => usuariosService.listar());
  ipcMain.handle("usuarios:obtener", async (_, id) => usuariosService.obtener(id));
  ipcMain.handle("usuarios:crear", async (_, payload) => usuariosService.crear(payload));
  ipcMain.handle("usuarios:actualizar", async (_, payload) => usuariosService.actualizar(payload));
  ipcMain.handle("usuarios:toggle", async (_, id) => usuariosService.toggle(id));
  ipcMain.handle("usuarios:eliminar", async (_, id) => usuariosService.eliminar(id));
}

module.exports = { registerUsuariosHandlers };
