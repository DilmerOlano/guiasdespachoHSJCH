const { statement } = require("../database/connection");
const { auditoriaService } = require("./auditoria.service");
const { sessionStore } = require("./auth.service");
const { getEnv } = require("../config/env");

function sanitizeSessionUser(user, loginAt) {
  return {
    id: user.id,
    username: user.username,
    nombre_completo: user.nombre_completo,
    rol: user.rol,
    must_change_password: Boolean(user.must_change_password),
    login_at: loginAt || new Date().toISOString(),
    last_activity_at: new Date().toISOString()
  };
}

function sessionIdleTimeoutMs() {
  return Number(getEnv("SESSION_IDLE_TIMEOUT_MINUTES", "30")) * 60 * 1000;
}

function sessionMaxLifetimeMs() {
  return Number(getEnv("SESSION_MAX_LIFETIME_HOURS", "8")) * 60 * 60 * 1000;
}

function isSessionExpired(storedSession) {
  const loginAt = new Date(storedSession?.login_at || 0).getTime();
  const lastActivityAt = new Date(storedSession?.last_activity_at || storedSession?.login_at || 0).getTime();
  const now = Date.now();
  if (!Number.isFinite(loginAt) || !Number.isFinite(lastActivityAt)) return true;
  if (now - loginAt > sessionMaxLifetimeMs()) return true;
  if (now - lastActivityAt > sessionIdleTimeoutMs()) return true;
  return false;
}

function currentSession() {
  const storedSession = sessionStore.get("session", null);
  if (!storedSession?.id) {
    return null;
  }

  if (isSessionExpired(storedSession)) {
    auditoriaService.log({
      usuarioId: storedSession.id,
      accion: "SESSION_EXPIRED",
      tabla: "usuarios",
      modulo: "seguridad",
      nivel: "WARNING",
      registroId: storedSession.id,
      detalle: {
        login_at: storedSession.login_at,
        last_activity_at: storedSession.last_activity_at || storedSession.login_at
      }
    });
    sessionStore.delete("session");
    return null;
  }

  const user = statement(
    `
      SELECT id, username, nombre_completo, rol, activo, must_change_password
      FROM usuarios
      WHERE id = ?
    `
  ).get(storedSession.id);

  if (!user || Number(user.activo || 0) !== 1) {
    sessionStore.delete("session");
    return null;
  }

  const refreshedSession = sanitizeSessionUser(user, storedSession.login_at);
  sessionStore.set("session", refreshedSession);
  return refreshedSession;
}

function requireSession() {
  const session = currentSession();
  if (!session) {
    auditoriaService.log({
      usuarioId: null,
      accion: "ACCESS_DENIED",
      tabla: "sesion",
      modulo: "seguridad",
      nivel: "WARNING",
      detalle: { reason: "invalid_session" }
    });
    throw new Error("Sesion no valida. Vuelve a iniciar sesion.");
  }
  return session;
}

function requireAdmin() {
  const session = requireSession();
  if (session.rol !== "ADMIN") {
    auditoriaService.log({
      usuarioId: session.id,
      accion: "ACCESS_DENIED",
      tabla: "usuarios",
      modulo: "seguridad",
      nivel: "WARNING",
      registroId: session.id,
      detalle: { reason: "admin_required", rol: session.rol }
    });
    throw new Error("No tienes permisos para realizar esta accion.");
  }
  return session;
}

function canOperateGuides() {
  return requireSession();
}

module.exports = { currentSession, requireSession, requireAdmin, canOperateGuides };
