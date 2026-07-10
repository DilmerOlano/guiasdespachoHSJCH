const fs = require("fs");
const path = require("path");
const { app, shell } = require("electron");
const { getDatabasePath } = require("../database/connection");
const { currentSession, requireAdmin, requireSession } = require("./authz.service");
const { auditoriaService } = require("./auditoria.service");
const { backupService } = require("./backup.service");

function ensureDirectory(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
  return dirPath;
}

function reportsDirectory() {
  return ensureDirectory(path.join(app.getPath("documents"), "GuiasHospital", "reportes"));
}

function backupDirectory() {
  return backupService.backupDirectory();
}

function guidesDirectory() {
  return ensureDirectory(path.join(app.getPath("documents"), "GuiasHospital", "guias"));
}

function normalizeResolvedPath(targetPath) {
  return path.resolve(String(targetPath || "")).toLowerCase();
}

function isSameOrInsidePath(targetPath, allowedBasePath) {
  const target = normalizeResolvedPath(targetPath);
  const base = normalizeResolvedPath(allowedBasePath);
  return target === base || target.startsWith(`${base}${path.sep}`);
}

function assertAllowedOpenPath(targetPath) {
  if (!String(targetPath || "").trim()) {
    throw new Error("Ruta no valida.");
  }

  const resolvedTarget = path.resolve(String(targetPath));
  const allowedRoots = [
    reportsDirectory(),
    backupDirectory(),
    guidesDirectory(),
    path.dirname(getDatabasePath())
  ];

  const isAllowed = allowedRoots.some((allowedRoot) => isSameOrInsidePath(resolvedTarget, allowedRoot));
  if (!isAllowed) {
    throw new Error("La ruta solicitada no esta permitida.");
  }

  return resolvedTarget;
}

function sanitizeBackupName(backupName) {
  const normalized = String(backupName || "").trim();
  if (!normalized || normalized !== path.basename(normalized) || !normalized.endsWith(".sqlite")) {
    throw new Error("Backup no valido.");
  }

  return normalized;
}

function resolveOpenLocation(locationKey) {
  const normalizedKey = String(locationKey || "").trim().toLowerCase();
  const locations = {
    reports: reportsDirectory(),
    backups: backupDirectory(),
    database: path.dirname(getDatabasePath())
  };

  const resolvedLocation = locations[normalizedKey];
  if (!resolvedLocation) {
    throw new Error("Ubicacion no permitida.");
  }

  return resolvedLocation;
}

const appService = {
  version() {
    requireSession();
    return { version: app.getVersion() };
  },

  info() {
    requireAdmin();
    const backupStatus = backupService.getBackupStatus();
    return {
      ok: true,
      data: {
        version: app.getVersion(),
        backupRetentionDays: backupStatus.retentionDays,
        automaticBackupHour: backupStatus.scheduleHour,
        lastBackupAt: backupStatus.lastBackupAt,
        lastAutomaticDate: backupStatus.lastAutomaticDate,
        lastBackupReason: backupStatus.lastReason,
        hardening: {
          localDataEncrypted: true,
          sessionProtected: true,
          rendererSandboxed: true
        }
      }
    };
  },

  openFile(filePath) {
    requireAdmin();
    const safePath = assertAllowedOpenPath(filePath);
    return shell.openPath(safePath);
  },

  backupDb() {
    requireAdmin();
    const backup = backupService.createBackup({ reason: "manual" });
    auditoriaService.log({
      usuarioId: currentSession()?.id || null,
      accion: "CREATE",
      tabla: "backups",
      modulo: "mantenimiento",
      registroId: null,
      detalle: {
        resumen: "Backup manual generado",
        tipo: "backup_manual",
        archivo: path.basename(backup.path),
        motivo: backup.reason,
        creado_en: backup.createdAt
      }
    });
    return backup;
  },

  listBackups() {
    requireAdmin();
    return {
      ok: true,
      data: backupService.listBackups().map(({ path: _path, ...backup }) => backup)
    };
  },

  openLocation(locationKey) {
    requireAdmin();
    return shell.openPath(resolveOpenLocation(locationKey));
  },

  openBackup(backupName) {
    requireAdmin();
    const safeName = sanitizeBackupName(backupName);
    return shell.openPath(path.join(backupDirectory(), safeName));
  },

  ensureDirectory
};

module.exports = { appService };
