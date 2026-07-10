const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { app } = require("electron");
const { reloadDbFromDisk, statement } = require("../database/connection");
const { decryptJson, encryptJson, isEncryptedJson } = require("../security/local-crypto");
const { auditoriaService } = require("./auditoria.service");
const { execute, query, refreshLocalCache } = require("./mysql-write.service");
const { ensurePasswordChanged, ensureStrongPassword } = require("./password-policy");
const { getEnv } = require("../config/env");
const { syncMysqlToLocal } = require("./mysql-sync.service");

const MAX_FAILED_ATTEMPTS = 3;
const LOCK_MS = 5 * 60 * 1000;

function sessionIdleTimeoutMs() {
  return Number(getEnv("SESSION_IDLE_TIMEOUT_MINUTES", "30")) * 60 * 1000;
}

function sessionMaxLifetimeMs() {
  return Number(getEnv("SESSION_MAX_LIFETIME_HOURS", "8")) * 60 * 60 * 1000;
}

function sanitizeSessionUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    nombre_completo: user.nombre_completo,
    rol: user.rol,
    must_change_password: Boolean(user.must_change_password),
    login_at: user.login_at || new Date().toISOString(),
    last_activity_at: user.last_activity_at || new Date().toISOString()
  };
}

function ensureSessionDir() {
  const dir = path.join(app.getPath("userData"), "session-data");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function sessionFilePath() {
  return path.join(ensureSessionDir(), "session.json");
}

const sessionStore = {
  get(key, fallback = null) {
    if (key !== "session") return fallback;

    try {
      const filePath = sessionFilePath();
      if (!fs.existsSync(filePath)) return fallback;
      const raw = fs.readFileSync(filePath, "utf8");
      return isEncryptedJson(raw) ? decryptJson(raw) : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    if (key !== "session") return;
    fs.writeFileSync(sessionFilePath(), encryptJson(value), "utf8");
  },

  delete(key) {
    if (key !== "session") return;
    const filePath = sessionFilePath();
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

function normalizeUsername(username = "") {
  return String(username).trim().toLowerCase();
}

function getLockDurationMs(failureCount = 0) {
  return failureCount >= MAX_FAILED_ATTEMPTS ? LOCK_MS : 0;
}

function buildIsoDate(ms) {
  return new Date(ms).toISOString().slice(0, 19).replace("T", " ");
}

function parseDbDate(value) {
  if (!value) return null;
  const parsed = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function computeRemainingSeconds(lockUntil) {
  const lockDate = parseDbDate(lockUntil);
  if (!lockDate) return 0;
  return Math.max(0, Math.ceil((lockDate.getTime() - Date.now()) / 1000));
}

function isSessionExpired(session) {
  const loginAt = new Date(session.login_at || 0).getTime();
  const lastActivityAt = new Date(session.last_activity_at || session.login_at || 0).getTime();
  const now = Date.now();

  if (!Number.isFinite(loginAt) || !Number.isFinite(lastActivityAt)) return true;
  if (now - loginAt > sessionMaxLifetimeMs()) return true;
  if (now - lastActivityAt > sessionIdleTimeoutMs()) return true;
  return false;
}

async function getAuthAttempt(username) {
  await syncMysqlToLocal({ force: true });
  reloadDbFromDisk();
  const normalizedUsername = normalizeUsername(username);
  return statement("SELECT * FROM auth_attempts WHERE username = ? COLLATE NOCASE").get(normalizedUsername);
}

async function persistAuthAttemptFailure(username) {
  const normalizedUsername = normalizeUsername(username);
  const existing = statement("SELECT * FROM auth_attempts WHERE username = ? COLLATE NOCASE").get(normalizedUsername);
  const nextFailureCount = Number(existing?.failure_count || 0) + 1;
  const lockDurationMs = getLockDurationMs(nextFailureCount);
  const lockUntil = lockDurationMs ? buildIsoDate(Date.now() + lockDurationMs) : null;

  await execute(
    `
      INSERT INTO auth_attempts (username, failure_count, last_failure_at, lock_until, last_success_at)
      VALUES (?, ?, NOW(), ?, NULL)
      ON DUPLICATE KEY UPDATE
        failure_count = VALUES(failure_count),
        last_failure_at = VALUES(last_failure_at),
        lock_until = VALUES(lock_until),
        actualizado_en = NOW()
    `,
    [normalizedUsername, nextFailureCount, lockUntil]
  );
  await refreshLocalCache();
  reloadDbFromDisk();

  return statement("SELECT * FROM auth_attempts WHERE username = ? COLLATE NOCASE").get(normalizedUsername);
}

async function clearFailures(username) {
  const normalizedUsername = normalizeUsername(username);
  await execute(
    `
      INSERT INTO auth_attempts (username, failure_count, last_failure_at, lock_until, last_success_at)
      VALUES (?, 0, NULL, NULL, NOW())
      ON DUPLICATE KEY UPDATE
        failure_count = 0,
        last_failure_at = NULL,
        lock_until = NULL,
        last_success_at = VALUES(last_success_at),
        actualizado_en = NOW()
    `,
    [normalizedUsername]
  );
  await refreshLocalCache();
  reloadDbFromDisk();
}

const authService = {
  async login({ username, password }) {
    const attempt = await getAuthAttempt(username);
    const remainingSeconds = computeRemainingSeconds(attempt?.lock_until);
    if (remainingSeconds > 0) {
      const userForAudit = statement(
        `
          SELECT id
          FROM usuarios
          WHERE username = ? COLLATE NOCASE
        `
      ).get(username);
      auditoriaService.log({
        usuarioId: userForAudit?.id || null,
        accion: "LOGIN_BLOCKED",
        tabla: "usuarios",
        modulo: "seguridad",
        nivel: "WARNING",
        registroId: userForAudit?.id || null,
        detalle: { username: normalizeUsername(username), failure_count: Number(attempt?.failure_count || 0), remainingSeconds }
      });
      throw new Error(`Acceso bloqueado temporalmente. Intenta de nuevo en ${remainingSeconds} segundos.`);
    }

    const syncResult = await syncMysqlToLocal({ force: true });
    if (syncResult.ok) {
      reloadDbFromDisk();
    }

    const user = statement(
      `
        SELECT id, username, password_hash, must_change_password, nombre_completo, rol
        FROM usuarios
        WHERE username = ? COLLATE NOCASE AND activo = 1
      `
    ).get(username);

    if (!user) {
      const failedAttempt = await persistAuthAttemptFailure(username);
      auditoriaService.log({
        usuarioId: null,
        accion: "LOGIN_FAILED",
        tabla: "usuarios",
        modulo: "seguridad",
        nivel: "WARNING",
        detalle: { username: normalizeUsername(username), reason: "user_not_found", failure_count: Number(failedAttempt?.failure_count || 0) }
      });
      throw new Error("Usuario o contrasena incorrectos");
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      const failedAttempt = await persistAuthAttemptFailure(username);
      auditoriaService.log({
        usuarioId: user.id,
        accion: "LOGIN_FAILED",
        tabla: "usuarios",
        modulo: "seguridad",
        nivel: "WARNING",
        registroId: user.id,
        detalle: { username: user.username, reason: "invalid_password", failure_count: Number(failedAttempt?.failure_count || 0) }
      });
      throw new Error("Usuario o contrasena incorrectos");
    }

    await clearFailures(username);

    const session = sanitizeSessionUser({
      id: user.id,
      username: user.username,
      nombre_completo: user.nombre_completo,
      rol: user.rol,
      must_change_password: Boolean(user.must_change_password),
      login_at: new Date().toISOString(),
      last_activity_at: new Date().toISOString()
    });

    sessionStore.set("session", session);
    auditoriaService.log({
      usuarioId: user.id,
      accion: "LOGIN",
      tabla: "usuarios",
      modulo: "seguridad",
      registroId: user.id,
      detalle: { username: user.username }
    });

    return { ok: true, user: session };
  },

  async logout() {
    const session = sessionStore.get("session");
    sessionStore.delete("session");

    if (session?.id) {
      auditoriaService.log({
        usuarioId: session.id,
        accion: "LOGOUT",
        tabla: "usuarios",
        modulo: "seguridad",
        registroId: session.id
      });
    }

    return { ok: true };
  },

  checkSession() {
    const session = sessionStore.get("session", null);
    if (!session?.id) {
      return { ok: true, user: null };
    }

    if (isSessionExpired(session)) {
      auditoriaService.log({
        usuarioId: session.id,
        accion: "SESSION_EXPIRED",
        tabla: "usuarios",
        modulo: "seguridad",
        nivel: "WARNING",
        registroId: session.id,
        detalle: {
          login_at: session.login_at,
          last_activity_at: session.last_activity_at,
          idle_timeout_minutes: Number(getEnv("SESSION_IDLE_TIMEOUT_MINUTES", "30")),
          max_lifetime_hours: Number(getEnv("SESSION_MAX_LIFETIME_HOURS", "8"))
        }
      });
      sessionStore.delete("session");
      return { ok: true, user: null };
    }

    const user = statement(
      `
        SELECT id, username, must_change_password, nombre_completo, rol, activo
        FROM usuarios
        WHERE id = ?
      `
    ).get(session.id);

    if (!user || Number(user.activo || 0) !== 1) {
      sessionStore.delete("session");
      return { ok: true, user: null };
    }

    const refreshedSession = sanitizeSessionUser({
      ...user,
      login_at: session.login_at,
      last_activity_at: new Date().toISOString()
    });
    sessionStore.set("session", refreshedSession);

    return { ok: true, user: refreshedSession };
  },

  async changePassword({ currentPassword, newPassword }) {
    const session = sessionStore.get("session", null);
    if (!session?.id) {
      throw new Error("Sesion no valida. Vuelve a iniciar sesion.");
    }

    const user = statement(
      `
        SELECT id, username, password_hash, must_change_password, nombre_completo, rol, activo
        FROM usuarios
        WHERE id = ?
      `
    ).get(session.id);

    if (!user || Number(user.activo || 0) !== 1) {
      throw new Error("Usuario no disponible para actualizar contrasena.");
    }

    ensureStrongPassword(newPassword, { username: user.username, nombreCompleto: user.nombre_completo });
    await ensurePasswordChanged(newPassword, user.password_hash);

    const requiresCurrentPassword = !Boolean(user.must_change_password);
    if (requiresCurrentPassword) {
      const validPassword = await bcrypt.compare(String(currentPassword || ""), user.password_hash);
      if (!validPassword) {
        throw new Error("La contrasena actual no es correcta.");
      }
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await execute(
      `
        UPDATE usuarios
        SET password_hash = ?, must_change_password = 0
        WHERE id = ?
      `,
      [passwordHash, user.id]
    );
    await refreshLocalCache();
    reloadDbFromDisk();

    const nextSession = sanitizeSessionUser({
      ...user,
      must_change_password: 0,
      login_at: session.login_at
    });
    sessionStore.set("session", nextSession);

    auditoriaService.log({
      usuarioId: user.id,
      accion: "UPDATE",
      tabla: "usuarios",
      modulo: "seguridad",
      registroId: user.id,
      detalle: { security_event: "password_changed" }
    });

    return { ok: true, user: nextSession };
  }
};

module.exports = { authService, sessionStore };
