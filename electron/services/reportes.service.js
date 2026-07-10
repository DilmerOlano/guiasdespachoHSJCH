const { reloadDbFromDisk, statement } = require("../database/connection");
const { auditoriaService } = require("./auditoria.service");
const { excelService } = require("./excel.service");
const { execute, refreshLocalCache } = require("./mysql-write.service");
const { pdfService } = require("./pdf.service");
const { currentSession, requireAdmin, requireSession } = require("./authz.service");
const { syncMysqlToLocal } = require("./mysql-sync.service");

function currentUserId() {
  return currentSession()?.id || 1;
}

function buildFilterClause(filters = {}, tableAlias = "") {
  const prefix = tableAlias ? `${tableAlias}.` : "";
  const clauses = ["1 = 1"];
  const params = [];

  if (filters.mes) {
    clauses.push(`strftime('%m', ${prefix}fecha_emision) = ?`);
    params.push(String(filters.mes).padStart(2, "0"));
  }

  if (filters.anio) {
    clauses.push(`strftime('%Y', ${prefix}fecha_emision) = ?`);
    params.push(String(filters.anio));
  }

  if (filters.destino_id) {
    clauses.push(`${prefix}destino_id = ?`);
    params.push(Number(filters.destino_id));
  }

  if (filters.estado) {
    clauses.push(`${prefix}estado = ?`);
    params.push(filters.estado);
  }

  return { whereSql: clauses.join(" AND "), params };
}

function queryRows(filters = {}) {
  const { whereSql, params } = buildFilterClause(filters);
  return statement(
    `
      SELECT *
      FROM v_guias
      WHERE ${whereSql}
      ORDER BY fecha_emision DESC, id DESC
    `
  ).all(...params);
}

function queryMetrics(filters = {}) {
  const { whereSql, params } = buildFilterClause(filters);
  return statement(
    `
      SELECT
        COUNT(*) AS total_guias,
        COALESCE(SUM(CASE WHEN estado = 'Impresa' THEN 1 ELSE 0 END), 0) AS guias_impresas,
        COALESCE(SUM(CASE WHEN estado = 'Entregada' THEN 1 ELSE 0 END), 0) AS guias_entregadas,
        COALESCE(SUM(CASE WHEN estado = 'Anulada' THEN 1 ELSE 0 END), 0) AS guias_anuladas,
        COALESCE(SUM(valorizado), 0) AS valor_total,
        COALESCE(SUM(nro_item), 0) AS total_productos,
        COALESCE(SUM(total_bultos), 0) AS total_bultos,
        (SELECT COUNT(*) FROM establecimientos WHERE activo = 1) AS establecimientos_activos
      FROM guias
      WHERE ${whereSql}
    `
  ).get(...params);
}

function queryRanking(filters = {}) {
  const rows = queryRows(filters).filter((row) => row.estado !== "Anulada");
  const grouped = new Map();

  rows.forEach((row) => {
    if (!grouped.has(row.destino_nombre)) {
      grouped.set(row.destino_nombre, { nombre: row.destino_nombre, total_guias: 0, valor_total: 0 });
    }

    const current = grouped.get(row.destino_nombre);
    current.total_guias += 1;
    current.valor_total += Number(row.valorizado || 0);
  });

  return Array.from(grouped.values()).sort((a, b) => b.total_guias - a.total_guias || b.valor_total - a.valor_total);
}

function queryEvolution(filters = {}) {
  const rows = queryRows(filters).filter((row) => row.estado !== "Anulada");
  const grouped = new Map();

  rows.forEach((row) => {
    const period = String(row.fecha_emision || "").slice(0, 7);
    if (!grouped.has(period)) {
      grouped.set(period, { periodo: period, total_guias: 0, total_productos: 0, valor_total: 0, total_bultos: 0 });
    }

    const current = grouped.get(period);
    current.total_guias += 1;
    current.total_productos += Number(row.nro_item || 0);
    current.valor_total += Number(row.valorizado || 0);
    current.total_bultos += Number(row.total_bultos || 0);
  });

  return Array.from(grouped.values()).sort((a, b) => a.periodo.localeCompare(b.periodo));
}

function queryTopProducts(filters = {}) {
  const { whereSql, params } = buildFilterClause(filters, "g");

  return statement(
    `
      SELECT
        ig.descripcion,
        COALESCE(ig.codigo_producto, '') AS codigo_producto,
        COALESCE(ig.categoria, '') AS categoria,
        COUNT(DISTINCT g.id) AS total_guias,
        COUNT(*) AS total_registros,
        COALESCE(SUM(ig.cantidad), 0) AS total_cantidad
      FROM items_guia ig
      JOIN guias g ON g.id = ig.guia_id
      WHERE ${whereSql}
        AND g.estado != 'Anulada'
      GROUP BY ig.descripcion, COALESCE(ig.codigo_producto, ''), COALESCE(ig.categoria, '')
      ORDER BY total_guias DESC, total_registros DESC, total_cantidad DESC, ig.descripcion ASC
    `
  ).all(...params);
}

function queryProductItems(filters = {}) {
  const { whereSql, params } = buildFilterClause(filters, "g");

  return statement(
    `
      SELECT
        ig.id,
        ig.guia_id,
        g.nro_guia,
        g.fecha_emision,
        g.estado,
        ed.nombre AS destino_nombre,
        ig.descripcion,
        COALESCE(ig.codigo_producto, '') AS codigo_producto,
        COALESCE(ig.categoria, '') AS categoria,
        COALESCE(ig.cantidad, 0) AS cantidad,
        COALESCE(ig.unidad, 'UND') AS unidad,
        COALESCE(ig.orden, 1) AS orden
      FROM items_guia ig
      JOIN guias g ON g.id = ig.guia_id
      JOIN establecimientos ed ON ed.id = g.destino_id
      WHERE ${whereSql}
        AND g.estado != 'Anulada'
      ORDER BY g.fecha_emision DESC, g.id DESC, ig.orden ASC, ig.id ASC
    `
  ).all(...params);
}

async function logExport(formato, path, filters, resumen) {
  await execute(
    `
      INSERT INTO reportes (usuario_id, fecha_desde, fecha_hasta, total_guias, total_bultos, valor_total, formato, archivo_path, filtros, estado)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'completado')
    `,
    [
      currentUserId(),
      null,
      null,
      resumen.total_guias || 0,
      resumen.total_bultos || 0,
      resumen.valor_total || 0,
      formato,
      path,
      JSON.stringify(filters || {})
    ]
  );
  await refreshLocalCache();

  await auditoriaService.log({
    usuarioId: currentUserId(),
    accion: formato === "excel" ? "EXPORT_EXCEL" : "EXPORT_PDF",
    tabla: "reportes",
    modulo: "reportes",
    detalle: { path, filters }
  });
}

const reportesService = {
  async dashboard(filters = {}) {
    requireSession();
    await syncMysqlToLocal({ force: true });
    reloadDbFromDisk();
    const metricas = queryMetrics(filters);
    const ranking = queryRanking(filters);
    const evolucion = queryEvolution(filters);
    const productosDestacados = queryTopProducts(filters);
    const productosDetalle = queryProductItems(filters);
    const rows = queryRows(filters);
    return { ok: true, metricas, ranking, evolucion, productosDestacados, productosDetalle, rows };
  },

  async exportarExcel(filters = {}) {
    requireAdmin();
    await syncMysqlToLocal({ force: true });
    reloadDbFromDisk();
    const resumen = queryMetrics(filters);
    const rows = queryRows(filters);
    const ranking = queryRanking(filters);
    const path = await excelService.exportarGuias(resumen, filters, rows, ranking);
    await logExport("excel", path, filters, resumen);
    return { ok: true, path };
  },

  async exportarPdf(filters = {}) {
    requireAdmin();
    await syncMysqlToLocal({ force: true });
    reloadDbFromDisk();
    const resumen = queryMetrics(filters);
    const rows = queryRows(filters);
    const path = await pdfService.generarReporte(resumen, filters, rows);
    await logExport("pdf", path, filters, resumen);
    return { ok: true, path };
  }
};

module.exports = { reportesService };
