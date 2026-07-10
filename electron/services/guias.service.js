const { reloadDbFromDisk, statement } = require("../database/connection");
const { buildCreateDetail, buildDeleteDetail, buildTransitionDetail, buildUpdateDetail, sanitizeGuideItems, sanitizeGuideRecord } = require("./audit-helpers");
const { auditoriaService } = require("./auditoria.service");
const { pdfService } = require("./pdf.service");
const authzService = require("./authz.service");
const {
  buildValorizado,
  ensureDeletable,
  ensureEditable,
  ensureStringLength,
  normalizeGuidePayload,
  toPositiveInteger
} = require("./guia-validation");
const mysqlWriteService = require("./mysql-write.service");
const mysqlSyncService = require("./mysql-sync.service");

const guideFieldLabels = {
  nro_guia: "Codigo de guia",
  origen_id: "Origen",
  destino_id: "Destino",
  fecha_emision: "Fecha de emision",
  fecha_recojo: "Fecha de recojo",
  recepcionista: "Recepcionista",
  nro_item: "Numero de items",
  valorizado: "Valor total",
  nro_bultos: "Numero de bultos",
  total_bultos: "Total de bultos",
  peso_referencia: "Peso de referencia",
  estado: "Estado",
  motivo_anulacion: "Motivo de anulacion",
  usuario_id: "Usuario responsable",
  impreso_por_id: "Impreso por",
  entregado_por_id: "Entregado por",
  items: "Items"
};

function createGuiasService({
  authz = authzService,
  audit = auditoriaService,
  dbStatement = statement,
  pdf = pdfService,
  sync = mysqlSyncService,
  write = mysqlWriteService
} = {}) {
  function currentUserId() {
    return authz.currentSession()?.id || 1;
  }

  async function syncAndReload(force = true) {
    const syncResult = await sync.syncMysqlToLocal({ force });
    if (syncResult.ok) {
      reloadDbFromDisk();
    }
  }

  function ensureExistingReference(tableName, id, fieldName) {
    const normalizedId = toPositiveInteger(id, fieldName);
    const row = dbStatement(`SELECT id, activo FROM ${tableName} WHERE id = ?`).get(normalizedId);
    if (!row || Number(row.activo || 0) !== 1) {
      throw new Error(`${fieldName} no existe o esta inactivo.`);
    }
    return normalizedId;
  }

  function getNextGuideNumber() {
    const row = dbStatement("SELECT COUNT(*) AS total FROM guias").get();
    const totalGuides = Number(row?.total || 0);
    return String(totalGuides + 1);
  }

  function getGuideSequenceNumber(id) {
    const row = dbStatement("SELECT COUNT(*) AS numero FROM guias WHERE id <= ?").get(id);
    return Number(row?.numero || 0);
  }

  function withGuideNumber(guia) {
    if (!guia) return null;
    return {
      ...guia,
      numero_guia: getGuideSequenceNumber(guia.id)
    };
  }

  async function saveItems(connection, guiaId, items) {
    await connection.execute("DELETE FROM items_guia WHERE guia_id = ?", [guiaId]);

    for (const item of items) {
      const subtotal = Number(item.cantidad || 0) * Number(item.precio_unitario || 0);
      await connection.execute(
        `
          INSERT INTO items_guia (
            guia_id, descripcion, codigo_producto, categoria, cantidad_cajas,
            unidades_por_caja, cantidad, unidad, precio_unitario, subtotal, orden
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          guiaId,
          item.descripcion,
          item.codigo_producto,
          item.categoria,
          item.cantidad_cajas,
          item.unidades_por_caja,
          item.cantidad,
          item.unidad,
          item.precio_unitario,
          subtotal,
          item.orden
        ]
      );
    }
  }

  return {
    async siguienteNumero() {
      authz.canOperateGuides();
      await syncAndReload();
      return { ok: true, numero: getNextGuideNumber() };
    },

    async listar(filters = {}) {
      authz.canOperateGuides();
      await syncAndReload(false);
      const term = (filters.search || "").trim();
      const estado = filters.estado || "";

      const data = dbStatement(
        `
          SELECT *
          FROM v_guias
          WHERE (
            ? = ''
            OR COALESCE(nro_guia, '') LIKE '%' || ? || '%'
            OR COALESCE(recepcionista, '') LIKE '%' || ? || '%'
            OR destino_nombre LIKE '%' || ? || '%'
            OR origen_nombre LIKE '%' || ? || '%'
          )
          AND (? = '' OR estado = ?)
          ORDER BY id ASC
        `
      ).all(term, term, term, term, term, estado, estado);

      return { ok: true, data: data.map(withGuideNumber) };
    },

    async obtener(id) {
      authz.canOperateGuides();
      await syncAndReload();
      const guia = dbStatement("SELECT * FROM v_guias WHERE id = ?").get(id);
      const items = dbStatement("SELECT * FROM items_guia WHERE guia_id = ? ORDER BY orden").all(id);
      return { ok: true, data: guia ? { ...withGuideNumber(guia), items } : null };
    },

    async crear(payload) {
      authz.canOperateGuides();
      await syncAndReload();
      const normalizedPayload = normalizeGuidePayload(payload, { ensureExistingReference });
      const items = normalizedPayload.items;
      const valorizado = buildValorizado(items);
      const nroItem = items.length;

      if (normalizedPayload.nro_guia) {
        const existing = dbStatement("SELECT id FROM guias WHERE nro_guia = ? COLLATE NOCASE").get(normalizedPayload.nro_guia);
        if (existing) throw new Error("El codigo de guia ya existe");
      }

      const guideId = await write.withTransaction(async (connection) => {
        const [result] = await connection.execute(
          `
            INSERT INTO guias (
              nro_guia, origen_id, destino_id, fecha_emision, fecha_recojo,
              recepcionista, nro_item, valorizado, nro_bultos, total_bultos,
              peso_referencia, estado, usuario_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Registrada', ?)
          `,
          [
            normalizedPayload.nro_guia,
            normalizedPayload.origen_id,
            normalizedPayload.destino_id,
            normalizedPayload.fecha_emision,
            normalizedPayload.fecha_recojo,
            normalizedPayload.recepcionista,
            nroItem,
            valorizado,
            normalizedPayload.nro_bultos,
            normalizedPayload.total_bultos,
            normalizedPayload.peso_referencia,
            currentUserId()
          ]
        );

        await saveItems(connection, result.insertId, items);
        return result.insertId;
      });
      await write.refreshLocalCache();

      audit.log({
        usuarioId: currentUserId(),
        accion: "CREATE",
        tabla: "guias",
        registroId: guideId,
        modulo: "guias",
        detalle: buildCreateDetail("Guia", {
          ...sanitizeGuideRecord({
            id: guideId,
            ...normalizedPayload,
            nro_item: nroItem,
            valorizado,
            estado: "Registrada",
            usuario_id: currentUserId()
          }),
          items: sanitizeGuideItems(items)
        })
      });

      return this.obtener(guideId);
    },

    async actualizar(payload) {
      authz.requireAdmin();
      await syncAndReload();
      const normalizedPayload = normalizeGuidePayload(payload, { requireId: true, ensureExistingReference });
      const guia = dbStatement("SELECT * FROM guias WHERE id = ?").get(normalizedPayload.id);
      ensureEditable(guia);
      const currentItems = dbStatement("SELECT * FROM items_guia WHERE guia_id = ? ORDER BY orden").all(normalizedPayload.id);

      if (normalizedPayload.nro_guia) {
        const existing = dbStatement("SELECT id FROM guias WHERE nro_guia = ? COLLATE NOCASE AND id != ?").get(normalizedPayload.nro_guia, normalizedPayload.id);
        if (existing) throw new Error("El codigo de guia ya existe");
      }

      const items = normalizedPayload.items;
      const valorizado = buildValorizado(items);
      const beforeGuide = {
        ...sanitizeGuideRecord(guia),
        items: sanitizeGuideItems(currentItems)
      };
      const afterGuide = {
        ...sanitizeGuideRecord({
          ...guia,
          ...normalizedPayload,
          nro_item: items.length,
          valorizado
        }),
        items: sanitizeGuideItems(items)
      };

      await write.withTransaction(async (connection) => {
        await connection.execute(
          `
            UPDATE guias
            SET nro_guia = ?, origen_id = ?, destino_id = ?, recepcionista = ?, nro_bultos = ?, total_bultos = ?,
                peso_referencia = ?, fecha_emision = ?, fecha_recojo = ?, nro_item = ?, valorizado = ?,
                actualizado_en = CURRENT_TIMESTAMP
            WHERE id = ?
          `,
          [
            normalizedPayload.nro_guia,
            normalizedPayload.origen_id,
            normalizedPayload.destino_id,
            normalizedPayload.recepcionista,
            normalizedPayload.nro_bultos,
            normalizedPayload.total_bultos,
            normalizedPayload.peso_referencia,
            normalizedPayload.fecha_emision,
            normalizedPayload.fecha_recojo,
            items.length,
            valorizado,
            normalizedPayload.id
          ]
        );

        await saveItems(connection, normalizedPayload.id, items);
      });
      await write.refreshLocalCache();

      audit.log({
        usuarioId: currentUserId(),
        accion: "UPDATE",
        tabla: "guias",
        registroId: normalizedPayload.id,
        modulo: "guias",
        detalle: buildUpdateDetail("Guia", beforeGuide, afterGuide, guideFieldLabels, {
          items_changed: JSON.stringify(beforeGuide.items) !== JSON.stringify(afterGuide.items)
        })
      });

      return this.obtener(normalizedPayload.id);
    },

    async imprimir(id, shell) {
      authz.canOperateGuides();
      const response = await this.obtener(id);
      const guia = response.data;
      ensureEditable(guia);

      if (!String(guia.nro_guia || "").trim()) {
        throw new Error("El codigo de guia es obligatorio antes de imprimir");
      }

      const pdfPath = await pdf.generarGuia(guia, guia.items || []);
      const beforeGuide = sanitizeGuideRecord(guia);
      const afterGuide = sanitizeGuideRecord({
        ...guia,
        estado: "Impresa",
        impreso_por_id: currentUserId()
      });
      await write.execute(
        `
          UPDATE guias
          SET estado = 'Impresa', impreso_en = CURRENT_TIMESTAMP, impreso_por_id = ?, actualizado_en = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
        [currentUserId(), id]
      );
      await write.refreshLocalCache();

      audit.log({
        usuarioId: currentUserId(),
        accion: "PRINT",
        tabla: "guias",
        registroId: id,
        modulo: "guias",
        detalle: buildTransitionDetail("Guia", beforeGuide, afterGuide, guideFieldLabels, { pdf_path: pdfPath })
      });

      if (shell) {
        await shell.openPath(pdfPath);
      }

      return { ok: true, path: pdfPath };
    },

    async entregar(id) {
      authz.canOperateGuides();
      await syncAndReload();
      const guideId = toPositiveInteger(id, "La guia");
      const guia = dbStatement("SELECT * FROM guias WHERE id = ?").get(guideId);
      if (!guia) throw new Error("Guia no encontrada");
      if (guia.estado !== "Impresa") throw new Error("Solo se puede entregar una guia impresa");
      const beforeGuide = sanitizeGuideRecord(guia);
      const afterGuide = sanitizeGuideRecord({
        ...guia,
        estado: "Entregada",
        entregado_por_id: currentUserId()
      });

      await write.execute(
        `
          UPDATE guias
          SET estado = 'Entregada', entregado_en = CURRENT_TIMESTAMP, entregado_por_id = ?, actualizado_en = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
        [currentUserId(), guideId]
      );
      await write.refreshLocalCache();

      audit.log({
        usuarioId: currentUserId(),
        accion: "DELIVER",
        tabla: "guias",
        modulo: "guias",
        registroId: guideId,
        detalle: buildTransitionDetail("Guia", beforeGuide, afterGuide, guideFieldLabels)
      });

      return { ok: true };
    },

    async anular({ id, motivo }) {
      authz.requireAdmin();
      await syncAndReload();
      const guideId = toPositiveInteger(id, "La guia");
      const reason = ensureStringLength(motivo, 300, "El motivo de anulacion") || null;
      const guia = dbStatement("SELECT * FROM guias WHERE id = ?").get(guideId);
      if (!guia) throw new Error("Guia no encontrada");
      if (guia.estado === "Entregada") throw new Error("Una guia entregada no puede anularse");
      if (guia.estado === "Anulada") throw new Error("La guia ya esta anulada");
      const beforeGuide = sanitizeGuideRecord(guia);
      const afterGuide = sanitizeGuideRecord({
        ...guia,
        estado: "Anulada",
        motivo_anulacion: reason
      });

      await write.execute(
        `
          UPDATE guias
          SET estado = 'Anulada', motivo_anulacion = ?, actualizado_en = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
        [reason, guideId]
      );
      await write.refreshLocalCache();

      audit.log({
        usuarioId: currentUserId(),
        accion: "CANCEL",
        tabla: "guias",
        registroId: guideId,
        modulo: "guias",
        detalle: buildTransitionDetail("Guia", beforeGuide, afterGuide, guideFieldLabels)
      });

      return { ok: true };
    },

    async eliminar(id) {
      authz.requireAdmin();
      await syncAndReload();
      const guideId = toPositiveInteger(id, "La guia");
      const guia = dbStatement("SELECT * FROM guias WHERE id = ?").get(guideId);
      ensureDeletable(guia);

      const items = dbStatement("SELECT * FROM items_guia WHERE guia_id = ? ORDER BY orden").all(guideId);
      await write.withTransaction(async (connection) => {
        await connection.execute("DELETE FROM items_guia WHERE guia_id = ?", [guideId]);
        await connection.execute("DELETE FROM guias WHERE id = ?", [guideId]);
      });
      await write.refreshLocalCache();

      audit.log({
        usuarioId: currentUserId(),
        accion: "DELETE",
        tabla: "guias",
        registroId: guideId,
        modulo: "guias",
        detalle: buildDeleteDetail("Guia", {
          ...sanitizeGuideRecord(guia),
          items: sanitizeGuideItems(items)
        })
      });

      return { ok: true };
    },

    async items(guiaId) {
      authz.canOperateGuides();
      await syncAndReload();
      const guideId = toPositiveInteger(guiaId, "La guia");
      const data = dbStatement("SELECT * FROM items_guia WHERE guia_id = ? ORDER BY orden").all(guideId);
      return { ok: true, data };
    }
  };
}

const guiasService = createGuiasService();

module.exports = { createGuiasService, guiasService };
