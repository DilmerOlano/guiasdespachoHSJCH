const { auditoriaQueryService } = require("../services/auditoria-query.service");

function registerAuditoriaHandlers({ ipcMain }) {
  ipcMain.handle("auditoria:listar", async (_, filters) => auditoriaQueryService.listar(filters));
}

module.exports = { registerAuditoriaHandlers };
