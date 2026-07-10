const { authService } = require("../services/auth.service");

function registerAuthHandlers({ ipcMain }) {
  ipcMain.handle("auth:login", async (_, payload) => authService.login(payload));
  ipcMain.handle("auth:logout", async () => authService.logout());
  ipcMain.handle("auth:check-session", async () => authService.checkSession());
  ipcMain.handle("auth:change-password", async (_, payload) => authService.changePassword(payload));
}

module.exports = { registerAuthHandlers };
