const fs = require("fs");
const path = require("path");
const { app } = require("electron");
const { getDatabasePath } = require("../database/connection");

const RETENTION_DAYS = 30;
const SCHEDULE_HOUR = 23;
const CHECK_INTERVAL_MS = 60 * 1000;

let schedulerHandle = null;

function ensureDirectory(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
  return dirPath;
}

function backupDirectory() {
  return ensureDirectory(path.join(app.getPath("documents"), "GuiasHospital", "backups"));
}

function stateFilePath() {
  return path.join(ensureDirectory(path.join(app.getPath("userData"), "maintenance")), "backup-state.json");
}

function readState() {
  try {
    const filePath = stateFilePath();
    if (!fs.existsSync(filePath)) {
      return { lastBackupAt: null, lastAutomaticDate: null, lastReason: null };
    }

    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return { lastBackupAt: null, lastAutomaticDate: null, lastReason: null };
  }
}

function writeState(nextState) {
  fs.writeFileSync(stateFilePath(), JSON.stringify(nextState, null, 2), "utf8");
}

function formatDatePart(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function formatTimestampPart(date = new Date()) {
  return date.toISOString().replace(/[:T]/g, "-").slice(0, 19);
}

function listBackups() {
  const directory = backupDirectory();
  const files = fs
    .readdirSync(directory)
    .filter((file) => file.endsWith(".sqlite"))
    .map((file) => {
      const fullPath = path.join(directory, file);
      const stats = fs.statSync(fullPath);
      return {
        name: file,
        path: fullPath,
        size: stats.size,
        createdAt: stats.birthtime.toISOString(),
        updatedAt: stats.mtime.toISOString()
      };
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return files;
}

function pruneOldBackups(referenceDate = new Date()) {
  const threshold = new Date(referenceDate.getTime() - RETENTION_DAYS * 24 * 60 * 60 * 1000);

  listBackups().forEach((backup) => {
    if (new Date(backup.updatedAt) < threshold) {
      fs.unlinkSync(backup.path);
    }
  });
}

function createBackup({ reason = "manual", referenceDate = new Date() } = {}) {
  const source = getDatabasePath();
  if (!fs.existsSync(source)) {
    throw new Error("No se encontro la base de datos para generar el backup.");
  }

  const target = path.join(backupDirectory(), `db_guias_${reason}_${formatTimestampPart(referenceDate)}.sqlite`);
  fs.copyFileSync(source, target);
  pruneOldBackups(referenceDate);

  const state = readState();
  const nextState = {
    ...state,
    lastBackupAt: referenceDate.toISOString(),
    lastReason: reason
  };

  if (reason === "auto") {
    nextState.lastAutomaticDate = formatDatePart(referenceDate);
  }

  writeState(nextState);

  return {
    ok: true,
    path: target,
    reason,
    createdAt: referenceDate.toISOString()
  };
}

function runAutomaticBackupIfNeeded(referenceDate = new Date()) {
  const state = readState();
  const currentDate = formatDatePart(referenceDate);

  if (referenceDate.getHours() < SCHEDULE_HOUR) {
    pruneOldBackups(referenceDate);
    return null;
  }

  if (state.lastAutomaticDate === currentDate) {
    pruneOldBackups(referenceDate);
    return null;
  }

  return createBackup({ reason: "auto", referenceDate });
}

function startBackupScheduler() {
  if (schedulerHandle) return schedulerHandle;

  runAutomaticBackupIfNeeded();
  schedulerHandle = setInterval(() => {
    try {
      runAutomaticBackupIfNeeded();
    } catch (error) {
      console.error("Backup automatico fallido:", error);
    }
  }, CHECK_INTERVAL_MS);

  if (typeof schedulerHandle.unref === "function") {
    schedulerHandle.unref();
  }

  return schedulerHandle;
}

function getBackupStatus() {
  const state = readState();
  return {
    retentionDays: RETENTION_DAYS,
    scheduleHour: SCHEDULE_HOUR,
    lastBackupAt: state.lastBackupAt,
    lastAutomaticDate: state.lastAutomaticDate,
    lastReason: state.lastReason
  };
}

module.exports = {
  backupService: {
    backupDirectory,
    createBackup,
    listBackups,
    pruneOldBackups,
    runAutomaticBackupIfNeeded,
    startBackupScheduler,
    getBackupStatus
  }
};
