const { appService } = require("../services/app.service");

function registerAppHandlers({ ipcMain }) {
  ipcMain.handle("app:version", async () => appService.version());
  ipcMain.handle("app:info", async () => appService.info());
  ipcMain.handle("app:backup-db", async () => appService.backupDb());
  ipcMain.handle("app:list-backups", async () => appService.listBackups());
  ipcMain.handle("app:open-file", async (_, filePath) => appService.openFile(filePath));
  ipcMain.handle("app:open-location", async (_, locationKey) => appService.openLocation(locationKey));
  ipcMain.handle("app:open-backup", async (_, backupName) => appService.openBackup(backupName));
}

module.exports = { registerAppHandlers };
