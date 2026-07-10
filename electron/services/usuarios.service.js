const bcrypt = require("bcryptjs");
const { reloadDbFromDisk, statement } = require("../database/connection");
const { buildCreateDetail, buildDeleteDetail, buildTransitionDetail, buildUpdateDetail, sanitizeUserRecord } = require("./audit-helpers");
const { auditoriaService } = require("./auditoria.service");
const { currentSession, requireAdmin } = require("./authz.service");
const { execute, refreshLocalCache } = require("./mysql-write.service");
const { syncMysqlToLocal } = require("./mysql-sync.service");
const { ensurePasswordChanged, ensureStrongPassword, sanitizeSensitiveUserPayload } = require("./password-policy");

function currentUserId() {
  return currentSession()?.id || 1;
}

async function syncAndReload() {
  const syncResult = await syncMysqlToLocal({ force: true });
  if (syncResult.ok) {
    reloadDbFromDisk();
  }
}

function ensureActiveAdminsAfterToggle(targetId, nextActive) {
  const target = statement("SELECT * FROM usuarios WHERE id = ?").get(targetId);
  if (target.rol !== "ADMIN" || nextActive === 1) return;

  const admins = statement("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'ADMIN' AND activo = 1 AND id != ?").get(targetId);
  if (Number(admins?.total || 0) === 0) {
    throw new Error("No se puede desactivar al unico ADMIN activo");
  }
}

function ensureAdminRemainsAfterDelete(targetId) {
  const target = statement("SELECT * FROM usuarios WHERE id = ?").get(targetId);
  if (!target) {
    throw new Error("Usuario no encontrado");
  }

  if (target.rol !== "ADMIN" || Number(target.activo || 0) !== 1) return target;

  const admins = statement("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'ADMIN' AND activo = 1 AND id != ?").get(targetId);
  if (Number(admins?.total || 0) === 0) {
    throw new Error("No se puede eliminar al unico ADMIN activo");
  }

  return target;
}

function normalizeWords(value = "") {
  return String(value)
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function buildUsernameBase(nombreCompleto = "") {
  const words = normalizeWords(nombreCompleto);
  if (!words.length) return "";
  const firstName = words[0] || "";
  const firstLastName = words[1] || "";
  return [firstName, firstLastName].filter(Boolean).join(".");
}

function resolveUniqueUsername(nombreCompleto, currentId = null) {
  const baseUsername = buildUsernameBase(nombreCompleto);
  if (!baseUsername) {
    throw new Error("Ingrese nombre y apellido para generar el usuario");
  }

  let candidate = baseUsername;
  let suffix = 2;

  while (true) {
    const existing = currentId
      ? statement("SELECT id FROM usuarios WHERE username = ? COLLATE NOCASE AND id != ?").get(candidate, currentId)
      : statement("SELECT id FROM usuarios WHERE username = ? COLLATE NOCASE").get(candidate);

    if (!existing) {
      return candidate;
    }

    candidate = `${baseUsername}${suffix}`;
    suffix += 1;
  }
}

function ensureRequiredPassword(password = "") {
  if (!String(password || "").trim()) {
    throw new Error("La contrasena es obligatoria");
  }
}

const userFieldLabels = {
  username: "Usuario",
  nombre_completo: "Nombre completo",
  rol: "Rol",
  activo: "Estado activo",
  must_change_password: "Cambio obligatorio de contrasena"
};

const usuariosService = {
  async listar() {
    requireAdmin();
    await syncAndReload();
    const data = statement(
      "SELECT id, username, nombre_completo, rol, activo, creado_en FROM usuarios ORDER BY nombre_completo"
    ).all();

    return { ok: true, data };
  },

  async obtener(id) {
    requireAdmin();
    await syncAndReload();
    const data = statement(
      "SELECT id, username, nombre_completo, rol, activo, creado_en FROM usuarios WHERE id = ?"
    ).get(id);
    return { ok: true, data };
  },

  async crear(payload) {
    requireAdmin();
    await syncAndReload();
    ensureRequiredPassword(payload.password);
    const username = resolveUniqueUsername(payload.nombre_completo);
    ensureStrongPassword(payload.password, { username, nombreCompleto: payload.nombre_completo });

    const passwordHash = await bcrypt.hash(payload.password, 10);
    const result = await execute(
      `
        INSERT INTO usuarios (username, password_hash, must_change_password, nombre_completo, rol, activo)
        VALUES (?, ?, 0, ?, ?, ?)
      `,
      [username, passwordHash, payload.nombre_completo, payload.rol, payload.activo ? 1 : 0]
    );
    await refreshLocalCache();

    auditoriaService.log({
      usuarioId: currentUserId(),
      accion: "CREATE",
      tabla: "usuarios",
      modulo: "usuarios",
      registroId: result.insertId,
      detalle: buildCreateDetail(
        "Usuario",
        sanitizeUserRecord({
          id: result.insertId,
          username,
          nombre_completo: payload.nombre_completo,
          rol: payload.rol,
          activo: payload.activo ? 1 : 0,
          must_change_password: 0
        }),
        { password_defined: true }
      )
    });
    return this.obtener(result.insertId);
  },

  async actualizar(payload) {
    requireAdmin();
    await syncAndReload();
    const target = statement("SELECT * FROM usuarios WHERE id = ?").get(payload.id);
    if (!target) throw new Error("Usuario no encontrado");
    if (target.id === currentUserId()) throw new Error("No puedes editar el usuario actualmente logueado");

    ensureActiveAdminsAfterToggle(payload.id, payload.activo ? 1 : 0);
    const username = resolveUniqueUsername(payload.nombre_completo, payload.id);
    const hasNewPassword = Boolean(String(payload.password || "").trim());
    if (hasNewPassword) {
      ensureStrongPassword(payload.password, { username, nombreCompleto: payload.nombre_completo });
      await ensurePasswordChanged(payload.password, target.password_hash);
    }
    const passwordHash = hasNewPassword ? await bcrypt.hash(payload.password, 10) : target.password_hash;
    const mustChangePassword = hasNewPassword ? 0 : Number(target.must_change_password || 0);
    const beforeUser = sanitizeUserRecord(target);
    const afterUser = sanitizeUserRecord({
      ...target,
      username,
      nombre_completo: payload.nombre_completo,
      rol: payload.rol,
      activo: payload.activo ? 1 : 0,
      must_change_password: mustChangePassword
    });

    await execute(
      `
        UPDATE usuarios
        SET username = ?, password_hash = ?, must_change_password = ?, nombre_completo = ?, rol = ?, activo = ?
        WHERE id = ?
      `,
      [username, passwordHash, mustChangePassword, payload.nombre_completo, payload.rol, payload.activo ? 1 : 0, payload.id]
    );
    await refreshLocalCache();

    auditoriaService.log({
      usuarioId: currentUserId(),
      accion: "UPDATE",
      tabla: "usuarios",
      modulo: "usuarios",
      registroId: payload.id,
      detalle: buildUpdateDetail("Usuario", beforeUser, afterUser, userFieldLabels, {
        password_changed: hasNewPassword
      })
    });
    return this.obtener(payload.id);
  },

  async toggle(id) {
    requireAdmin();
    await syncAndReload();
    const target = statement("SELECT * FROM usuarios WHERE id = ?").get(id);
    if (!target) throw new Error("Usuario no encontrado");
    if (target.id === currentUserId()) throw new Error("No puedes desactivar tu propio usuario");

    const nextActive = target.activo ? 0 : 1;
    ensureActiveAdminsAfterToggle(id, nextActive);
    const beforeUser = sanitizeUserRecord(target);
    const afterUser = sanitizeUserRecord({ ...target, activo: nextActive });

    await execute("UPDATE usuarios SET activo = ? WHERE id = ?", [nextActive, id]);
    await refreshLocalCache();
    auditoriaService.log({
      usuarioId: currentUserId(),
      accion: "TOGGLE",
      tabla: "usuarios",
      modulo: "usuarios",
      registroId: id,
      detalle: buildTransitionDetail("Usuario", beforeUser, afterUser, userFieldLabels)
    });
    return this.obtener(id);
  },

  async eliminar(id) {
    requireAdmin();
    await syncAndReload();
    const target = ensureAdminRemainsAfterDelete(id);
    if (target.id === currentUserId()) throw new Error("No puedes eliminar tu propio usuario");

    try {
      await execute("DELETE FROM usuarios WHERE id = ?", [id]);
    } catch (error) {
      if (error?.code === "ER_ROW_IS_REFERENCED_2" || /FOREIGN KEY/i.test(String(error.message || ""))) {
        throw new Error("No se puede eliminar porque el usuario esta siendo usado en guias, reportes o auditoria.");
      }
      throw error;
    }
    await refreshLocalCache();
    auditoriaService.log({
      usuarioId: currentUserId(),
      accion: "DELETE",
      tabla: "usuarios",
      modulo: "usuarios",
      registroId: id,
      detalle: buildDeleteDetail("Usuario", sanitizeUserRecord(target))
    });
    return { ok: true };
  }
};

module.exports = { usuariosService };
