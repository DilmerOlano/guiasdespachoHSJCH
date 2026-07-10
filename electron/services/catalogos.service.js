const { reloadDbFromDisk, statement } = require("../database/connection");
const { buildCreateDetail, buildDeleteDetail, buildTransitionDetail, buildUpdateDetail, sanitizeCatalogRecord } = require("./audit-helpers");
const { auditoriaService } = require("./auditoria.service");
const authzService = require("./authz.service");
const { normalizePeruMobile } = require("./catalogos-helpers");
const mysqlWriteService = require("./mysql-write.service");
const mysqlSyncService = require("./mysql-sync.service");

const catalogFieldLabels = {
  codigo: "Codigo",
  nombre: "Nombre",
  tipo: "Tipo",
  distrito: "Distrito",
  responsable: "Responsable",
  telefono: "Telefono",
  activo: "Estado activo"
};

function createCatalogosService({
  authz = authzService,
  audit = auditoriaService,
  dbStatement = statement,
  write = mysqlWriteService,
  sync = mysqlSyncService
} = {}) {
  function currentUserId() {
    return authz.currentSession()?.id || 1;
  }

  function ensureUnique(tableName, id, code) {
    const sql = id
      ? `SELECT id FROM ${tableName} WHERE codigo = ? COLLATE NOCASE AND id != ?`
      : `SELECT id FROM ${tableName} WHERE codigo = ? COLLATE NOCASE`;
    const found = id ? dbStatement(sql).get(code, id) : dbStatement(sql).get(code);
    if (found) throw new Error("El codigo ya existe");
  }

  async function syncAndReload() {
    const syncResult = await sync.syncMysqlToLocal({ force: true });
    if (syncResult.ok) {
      reloadDbFromDisk();
    }
  }

  async function deleteCatalog(tableName, id) {
    const existing = dbStatement(`SELECT * FROM ${tableName} WHERE id = ?`).get(id);
    if (!existing) {
      throw new Error("Registro no encontrado");
    }

    try {
      await write.execute(`DELETE FROM ${tableName} WHERE id = ?`, [id]);
    } catch (error) {
      if (error?.code === "ER_ROW_IS_REFERENCED_2" || /FOREIGN KEY/i.test(String(error.message || ""))) {
        throw new Error("No se puede eliminar porque el registro esta siendo usado en una guia.");
      }
      throw error;
    }

    await write.refreshLocalCache();
    return existing;
  }

  async function saveCatalog(tableName, payload, isCreate = false) {
    ensureUnique(tableName, payload.id, payload.codigo);
    const telefono = normalizePeruMobile(payload.telefono);

    if (isCreate) {
      const sql = tableName === "establecimientos"
        ? `
            INSERT INTO establecimientos (codigo, nombre, tipo, distrito, responsable, telefono, activo, creado_por)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `
        : `
            INSERT INTO origenes (codigo, nombre, tipo, distrito, responsable, telefono, activo)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `;

      const result = tableName === "establecimientos"
        ? await write.execute(sql, [
            payload.codigo,
            payload.nombre,
            payload.tipo,
            payload.distrito || "Chincha",
            payload.responsable || null,
            telefono,
            payload.activo ? 1 : 0,
            currentUserId()
          ])
        : await write.execute(sql, [
            payload.codigo,
            payload.nombre,
            payload.tipo,
            payload.distrito || "",
            payload.responsable || null,
            telefono,
            payload.activo ? 1 : 0
          ]);

      await write.refreshLocalCache();
      return result.insertId;
    }

    await write.execute(
      `
        UPDATE ${tableName}
        SET codigo = ?, nombre = ?, tipo = ?, distrito = ?, responsable = ?, telefono = ?, activo = ?
        WHERE id = ?
      `,
      [
        payload.codigo,
        payload.nombre,
        payload.tipo,
        payload.distrito || "",
        payload.responsable || null,
        telefono,
        payload.activo ? 1 : 0,
        payload.id
      ]
    );

    await write.refreshLocalCache();
    return payload.id;
  }

  return {
    async listarOrigenes({ incluirInactivos = false } = {}) {
      authz.requireSession();
      await syncAndReload();
      const data = dbStatement(
        `SELECT * FROM origenes ${incluirInactivos ? "" : "WHERE activo = 1"} ORDER BY nombre`
      ).all();
      return { ok: true, data };
    },

    async obtenerOrigen(id) {
      authz.requireSession();
      await syncAndReload();
      return { ok: true, data: dbStatement("SELECT * FROM origenes WHERE id = ?").get(id) };
    },

    async crearOrigen(payload) {
      authz.requireAdmin();
      await syncAndReload();
      const id = await saveCatalog("origenes", payload, true);
      audit.log({
        usuarioId: currentUserId(),
        accion: "CREATE",
        tabla: "origenes",
        modulo: "catalogos",
        registroId: id,
        detalle: buildCreateDetail("Origen", sanitizeCatalogRecord({ ...payload, id, activo: payload.activo ? 1 : 0 }))
      });
      return this.obtenerOrigen(id);
    },

    async actualizarOrigen(payload) {
      authz.requireAdmin();
      await syncAndReload();
      const current = dbStatement("SELECT * FROM origenes WHERE id = ?").get(payload.id);
      if (!current) throw new Error("Registro no encontrado");
      const id = await saveCatalog("origenes", payload, false);
      audit.log({
        usuarioId: currentUserId(),
        accion: "UPDATE",
        tabla: "origenes",
        modulo: "catalogos",
        registroId: id,
        detalle: buildUpdateDetail(
          "Origen",
          sanitizeCatalogRecord(current),
          sanitizeCatalogRecord({ ...current, ...payload, activo: payload.activo ? 1 : 0 }),
          catalogFieldLabels
        )
      });
      return this.obtenerOrigen(id);
    },

    async toggleOrigen(id) {
      authz.requireAdmin();
      await syncAndReload();
      const origin = dbStatement("SELECT * FROM origenes WHERE id = ?").get(id);
      if (!origin) throw new Error("Registro no encontrado");
      const beforeOrigin = sanitizeCatalogRecord(origin);
      const afterOrigin = sanitizeCatalogRecord({ ...origin, activo: origin.activo ? 0 : 1 });
      await write.execute("UPDATE origenes SET activo = ? WHERE id = ?", [origin.activo ? 0 : 1, id]);
      await write.refreshLocalCache();
      audit.log({
        usuarioId: currentUserId(),
        accion: "TOGGLE",
        tabla: "origenes",
        modulo: "catalogos",
        registroId: id,
        detalle: buildTransitionDetail("Origen", beforeOrigin, afterOrigin, catalogFieldLabels)
      });
      return this.obtenerOrigen(id);
    },

    async eliminarOrigen(id) {
      authz.requireAdmin();
      await syncAndReload();
      const deleted = await deleteCatalog("origenes", id);
      audit.log({
        usuarioId: currentUserId(),
        accion: "DELETE",
        tabla: "origenes",
        modulo: "catalogos",
        registroId: id,
        detalle: buildDeleteDetail("Origen", sanitizeCatalogRecord(deleted))
      });
      return { ok: true };
    },

    async listarDestinos({ incluirInactivos = false } = {}) {
      authz.requireSession();
      await syncAndReload();
      const data = dbStatement(
        `SELECT * FROM establecimientos ${incluirInactivos ? "" : "WHERE activo = 1"} ORDER BY nombre`
      ).all();
      return { ok: true, data };
    },

    async obtenerDestino(id) {
      authz.requireSession();
      await syncAndReload();
      return { ok: true, data: dbStatement("SELECT * FROM establecimientos WHERE id = ?").get(id) };
    },

    async crearDestino(payload) {
      authz.requireAdmin();
      await syncAndReload();
      const id = await saveCatalog("establecimientos", payload, true);
      audit.log({
        usuarioId: currentUserId(),
        accion: "CREATE",
        tabla: "establecimientos",
        modulo: "catalogos",
        registroId: id,
        detalle: buildCreateDetail("Destino", sanitizeCatalogRecord({ ...payload, id, activo: payload.activo ? 1 : 0 }))
      });
      return this.obtenerDestino(id);
    },

    async actualizarDestino(payload) {
      authz.requireAdmin();
      await syncAndReload();
      const current = dbStatement("SELECT * FROM establecimientos WHERE id = ?").get(payload.id);
      if (!current) throw new Error("Registro no encontrado");
      const id = await saveCatalog("establecimientos", payload, false);
      audit.log({
        usuarioId: currentUserId(),
        accion: "UPDATE",
        tabla: "establecimientos",
        modulo: "catalogos",
        registroId: id,
        detalle: buildUpdateDetail(
          "Destino",
          sanitizeCatalogRecord(current),
          sanitizeCatalogRecord({ ...current, ...payload, activo: payload.activo ? 1 : 0 }),
          catalogFieldLabels
        )
      });
      return this.obtenerDestino(id);
    },

    async toggleDestino(id) {
      authz.requireAdmin();
      await syncAndReload();
      const destination = dbStatement("SELECT * FROM establecimientos WHERE id = ?").get(id);
      if (!destination) throw new Error("Registro no encontrado");
      const beforeDestination = sanitizeCatalogRecord(destination);
      const afterDestination = sanitizeCatalogRecord({ ...destination, activo: destination.activo ? 0 : 1 });
      await write.execute("UPDATE establecimientos SET activo = ? WHERE id = ?", [destination.activo ? 0 : 1, id]);
      await write.refreshLocalCache();
      audit.log({
        usuarioId: currentUserId(),
        accion: "TOGGLE",
        tabla: "establecimientos",
        modulo: "catalogos",
        registroId: id,
        detalle: buildTransitionDetail("Destino", beforeDestination, afterDestination, catalogFieldLabels)
      });
      return this.obtenerDestino(id);
    },

    async eliminarDestino(id) {
      authz.requireAdmin();
      await syncAndReload();
      const deleted = await deleteCatalog("establecimientos", id);
      audit.log({
        usuarioId: currentUserId(),
        accion: "DELETE",
        tabla: "establecimientos",
        modulo: "catalogos",
        registroId: id,
        detalle: buildDeleteDetail("Destino", sanitizeCatalogRecord(deleted))
      });
      return { ok: true };
    }
  };
}

const catalogosService = createCatalogosService();

module.exports = { catalogosService, createCatalogosService };
