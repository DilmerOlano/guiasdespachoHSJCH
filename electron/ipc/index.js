const { registerAuthHandlers } = require("./auth.ipc");
const { registerGuiasHandlers } = require("./guias.ipc");
const { registerCatalogosHandlers } = require("./catalogos.ipc");
const { registerUsuariosHandlers } = require("./usuarios.ipc");
const { registerReportesHandlers } = require("./reportes.ipc");
const { registerAppHandlers } = require("./app.ipc");
const { registerAuditoriaHandlers } = require("./auditoria.ipc");

function registerIpcHandlers(deps) {
  registerAuthHandlers(deps);
  registerGuiasHandlers(deps);
  registerCatalogosHandlers(deps);
  registerUsuariosHandlers(deps);
  registerReportesHandlers(deps);
  registerAuditoriaHandlers(deps);
  registerAppHandlers(deps);
}

module.exports = { registerIpcHandlers };
