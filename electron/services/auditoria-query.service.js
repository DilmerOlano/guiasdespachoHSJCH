const { reloadDbFromDisk, statement } = require("../database/connection");
const { requireAdmin } = require("./authz.service");
const { syncMysqlToLocal } = require("./mysql-sync.service");

const auditoriaQueryService = {
  async listar(filters = {}) {
    requireAdmin();
    const syncResult = await syncMysqlToLocal({ force: true });
    if (syncResult.ok) {
    reloadDbFromDisk();
    }
    const term = (filters.search || "").trim();
    const accion = filters.accion || "";
    const nivel = filters.nivel || "";
    const modulo = filters.modulo || "";

    const data = statement(
      `
        SELECT
          a.id,
          a.usuario_id,
          a.accion,
          a.tabla,
          a.modulo,
          a.nivel,
          a.registro_id,
          a.detalle,
          a.fecha,
          u.username,
          u.nombre_completo
        FROM auditoria a
        LEFT JOIN usuarios u ON u.id = a.usuario_id
        WHERE (
          ? = ''
          OR COALESCE(a.accion, '') LIKE '%' || ? || '%'
          OR COALESCE(a.tabla, '') LIKE '%' || ? || '%'
          OR COALESCE(a.modulo, '') LIKE '%' || ? || '%'
          OR COALESCE(a.nivel, '') LIKE '%' || ? || '%'
          OR COALESCE(u.username, '') LIKE '%' || ? || '%'
          OR COALESCE(u.nombre_completo, '') LIKE '%' || ? || '%'
        )
        AND (? = '' OR a.accion = ?)
        AND (? = '' OR a.nivel = ?)
        AND (? = '' OR a.modulo = ?)
        ORDER BY a.fecha DESC, a.id DESC
      `
    ).all(term, term, term, term, term, term, term, accion, accion, nivel, nivel, modulo, modulo);

    return { ok: true, data };
  }
};

module.exports = { auditoriaQueryService };
