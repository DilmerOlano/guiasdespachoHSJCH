const { reportesService } = require("../services/reportes.service");

function registerReportesHandlers({ ipcMain }) {
  ipcMain.handle("reportes:dashboard", async (_, filters) => reportesService.dashboard(filters));
  ipcMain.handle("reportes:exportar-excel", async (_, filters) => reportesService.exportarExcel(filters));
  ipcMain.handle("reportes:exportar-pdf", async (_, filters) => reportesService.exportarPdf(filters));
}

module.exports = { registerReportesHandlers };
