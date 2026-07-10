const path = require("path");
const { app, BrowserWindow, ipcMain, shell } = require("electron");
const { initializeDatabase } = require("./database/init-runtime");
const { registerIpcHandlers } = require("./ipc");
const { backupService } = require("./services/backup.service");
const { validateProductionSecurity } = require("./security/deployment-guard");

const isDev = process.env.NODE_ENV !== "production";
const devUrl = "http://127.0.0.1:5173";

let mainWindow;

function renderStartupError(message) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const html = `
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Sistema de Guias HSJCH</title>
        <style>
          body {
            margin: 0;
            min-height: 100vh;
            display: grid;
            place-items: center;
            background: #0d2438;
            color: #ffffff;
            font-family: "Segoe UI", Arial, sans-serif;
          }
          .panel {
            width: min(560px, calc(100vw - 48px));
            border-radius: 20px;
            border: 1px solid rgba(148, 163, 184, 0.24);
            background: rgba(255, 255, 255, 0.08);
            padding: 24px;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.28);
          }
          h1 {
            margin: 0 0 12px;
            font-size: 24px;
          }
          p {
            margin: 0;
            line-height: 1.5;
            color: #dbe7f3;
          }
          code {
            display: inline-block;
            margin-top: 12px;
            padding: 8px 10px;
            border-radius: 10px;
            background: rgba(15, 23, 42, 0.4);
            color: #93c5fd;
          }
        </style>
      </head>
      <body>
        <div class="panel">
          <h1>No se pudo cargar la interfaz</h1>
          <p>${message}</p>
          <code>Reinicia con: npm.cmd run dev</code>
        </div>
      </body>
    </html>
  `;

  mainWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1080,
    height: 680,
    minWidth: 980,
    minHeight: 620,
    backgroundColor: "#0d2438",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      devTools: isDev
    }
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  mainWindow.webContents.on("did-fail-load", (_, __, description, validatedURL) => {
    renderStartupError(`La ventana no pudo cargar ${validatedURL || "la aplicacion"}. Detalle: ${description}`);
  });

  mainWindow.webContents.on("render-process-gone", (_, details) => {
    renderStartupError(`El proceso de renderizado se cerro inesperadamente. Motivo: ${details.reason}`);
  });

  if (isDev) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
}

app.whenReady().then(async () => {
  validateProductionSecurity();
  await initializeDatabase();
  registerIpcHandlers({ ipcMain, shell, app });
  backupService.startBackupScheduler();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error) => {
  console.error("Startup error:", error);
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
