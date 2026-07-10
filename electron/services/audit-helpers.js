const LEVEL_BY_ACTION = {
  LOGIN: "INFO",
  LOGOUT: "INFO",
  CREATE: "INFO",
  UPDATE: "INFO",
  TOGGLE: "WARNING",
  DELETE: "CRITICAL",
  PRINT: "INFO",
  DELIVER: "INFO",
  CANCEL: "CRITICAL",
  EXPORT_EXCEL: "INFO",
  EXPORT_PDF: "INFO",
  LOGIN_FAILED: "WARNING",
  LOGIN_BLOCKED: "WARNING",
  ACCESS_DENIED: "WARNING",
  SESSION_EXPIRED: "WARNING"
};

const MODULE_BY_TABLE = {
  usuarios: "usuarios",
  origenes: "catalogos",
  establecimientos: "catalogos",
  guias: "guias",
  reportes: "reportes",
  auditoria: "seguridad",
  sesion: "seguridad"
};

function resolveAuditLevel(action, explicitLevel = null) {
  return explicitLevel || LEVEL_BY_ACTION[action] || "INFO";
}

function resolveAuditModule(table, explicitModule = null) {
  return explicitModule || MODULE_BY_TABLE[table] || "sistema";
}

function normalizePrimitive(value) {
  if (value === undefined) return null;
  if (value === null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean") return value;
  return String(value);
}

function stableStringify(value) {
  return JSON.stringify(value === undefined ? null : value);
}

function safeClone(value) {
  if (value === undefined) return null;
  return JSON.parse(stableStringify(value));
}

function omitKeys(record, keys = []) {
  if (!record || typeof record !== "object") return record;
  const clone = { ...record };
  keys.forEach((key) => {
    delete clone[key];
  });
  return clone;
}

function buildFieldChanges(before = {}, after = {}, labels = {}) {
  const keys = Array.from(new Set([...Object.keys(before || {}), ...Object.keys(after || {})]));
  return keys
    .filter((key) => stableStringify(before?.[key]) !== stableStringify(after?.[key]))
    .map((key) => ({
      campo: key,
      etiqueta: labels[key] || key,
      antes: before?.[key] ?? null,
      despues: after?.[key] ?? null
    }));
}

function buildCreateDetail(entityName, after, extra = {}) {
  return {
    entidad: entityName,
    resumen: `${entityName} creado`,
    antes: null,
    despues: safeClone(after),
    cambios: [],
    extra: safeClone(extra)
  };
}

function buildUpdateDetail(entityName, before, after, labels = {}, extra = {}) {
  const changes = buildFieldChanges(before, after, labels);
  return {
    entidad: entityName,
    resumen: changes.length ? `${changes.length} cambio(s) aplicado(s) en ${entityName.toLowerCase()}` : `${entityName} revisado`,
    antes: safeClone(before),
    despues: safeClone(after),
    cambios: changes,
    extra: safeClone(extra)
  };
}

function buildDeleteDetail(entityName, before, extra = {}) {
  return {
    entidad: entityName,
    resumen: `${entityName} eliminado`,
    antes: safeClone(before),
    despues: null,
    cambios: [],
    extra: safeClone(extra)
  };
}

function buildTransitionDetail(entityName, before, after, labels = {}, extra = {}) {
  return buildUpdateDetail(entityName, before, after, labels, extra);
}

function sanitizeUserRecord(user = {}) {
  return {
    id: Number(user.id || 0) || null,
    username: user.username || null,
    nombre_completo: user.nombre_completo || null,
    rol: user.rol || null,
    activo: Number(user.activo || 0) === 1,
    must_change_password: Number(user.must_change_password || 0) === 1
  };
}

function sanitizeCatalogRecord(record = {}) {
  return {
    id: Number(record.id || 0) || null,
    codigo: record.codigo || null,
    nombre: record.nombre || null,
    tipo: record.tipo || null,
    distrito: record.distrito || null,
    responsable: record.responsable || null,
    telefono: record.telefono || null,
    activo: Number(record.activo || 0) === 1
  };
}

function sanitizeGuideRecord(record = {}) {
  return {
    id: Number(record.id || 0) || null,
    nro_guia: record.nro_guia || null,
    origen_id: Number(record.origen_id || 0) || null,
    destino_id: Number(record.destino_id || 0) || null,
    fecha_emision: record.fecha_emision || null,
    fecha_recojo: record.fecha_recojo || null,
    recepcionista: record.recepcionista || null,
    nro_item: Number(record.nro_item || 0),
    valorizado: Number(record.valorizado || 0),
    nro_bultos: Number(record.nro_bultos || 0),
    total_bultos: Number(record.total_bultos || 0),
    peso_referencia: Number(record.peso_referencia || 0),
    estado: record.estado || null,
    motivo_anulacion: record.motivo_anulacion || null,
    usuario_id: Number(record.usuario_id || 0) || null,
    impreso_por_id: Number(record.impreso_por_id || 0) || null,
    entregado_por_id: Number(record.entregado_por_id || 0) || null
  };
}

function sanitizeGuideItems(items = []) {
  return (items || []).map((item) => ({
    descripcion: item.descripcion || null,
    codigo_producto: item.codigo_producto || null,
    categoria: item.categoria || null,
    cantidad_cajas: Number(item.cantidad_cajas || 0),
    unidades_por_caja: Number(item.unidades_por_caja || 0),
    cantidad: Number(item.cantidad || 0),
    unidad: item.unidad || null,
    precio_unitario: Number(item.precio_unitario || 0),
    orden: Number(item.orden || 0)
  }));
}

module.exports = {
  buildCreateDetail,
  buildDeleteDetail,
  buildFieldChanges,
  buildTransitionDetail,
  buildUpdateDetail,
  normalizePrimitive,
  omitKeys,
  resolveAuditLevel,
  resolveAuditModule,
  sanitizeCatalogRecord,
  sanitizeGuideItems,
  sanitizeGuideRecord,
  sanitizeUserRecord
};
