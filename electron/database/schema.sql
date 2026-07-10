PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  must_change_password INTEGER NOT NULL DEFAULT 0 CHECK(must_change_password IN (0, 1)),
  nombre_completo TEXT NOT NULL,
  rol TEXT NOT NULL CHECK(rol IN ('ADMIN', 'ASISTENTE')),
  activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1)),
  creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS origenes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK(tipo IN ('almacen', 'hospital', 'otro')),
  distrito TEXT NOT NULL DEFAULT '',
  responsable TEXT DEFAULT NULL,
  telefono TEXT DEFAULT NULL,
  activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1)),
  creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS establecimientos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK(tipo IN ('centro_salud', 'puesto_salud', 'hospital', 'almacen', 'otro')),
  distrito TEXT NOT NULL DEFAULT 'Chincha',
  responsable TEXT DEFAULT NULL,
  telefono TEXT DEFAULT NULL,
  activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1)),
  creado_por INTEGER DEFAULT NULL REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS guias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nro_guia TEXT DEFAULT NULL,
  origen_id INTEGER NOT NULL REFERENCES origenes(id) ON DELETE RESTRICT,
  destino_id INTEGER NOT NULL REFERENCES establecimientos(id) ON DELETE RESTRICT,
  fecha_emision TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  fecha_recojo TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  recepcionista TEXT DEFAULT NULL,
  nro_item INTEGER NOT NULL DEFAULT 0,
  valorizado REAL NOT NULL DEFAULT 0.00,
  nro_bultos INTEGER NOT NULL DEFAULT 1,
  total_bultos INTEGER NOT NULL DEFAULT 1,
  peso_referencia REAL NOT NULL DEFAULT 0.00,
  estado TEXT NOT NULL DEFAULT 'Registrada' CHECK(estado IN ('Registrada', 'Impresa', 'Entregada', 'Anulada')),
  motivo_anulacion TEXT DEFAULT NULL,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  impreso_en TEXT DEFAULT NULL,
  impreso_por_id INTEGER DEFAULT NULL REFERENCES usuarios(id) ON DELETE SET NULL,
  entregado_en TEXT DEFAULT NULL,
  entregado_por_id INTEGER DEFAULT NULL REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS items_guia (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guia_id INTEGER NOT NULL REFERENCES guias(id) ON DELETE CASCADE,
  descripcion TEXT NOT NULL,
  codigo_producto TEXT DEFAULT NULL,
  categoria TEXT DEFAULT NULL,
  cantidad_cajas INTEGER NOT NULL DEFAULT 0,
  unidades_por_caja INTEGER NOT NULL DEFAULT 1,
  cantidad REAL NOT NULL DEFAULT 0,
  unidad TEXT NOT NULL DEFAULT 'UND',
  precio_unitario REAL NOT NULL DEFAULT 0.00,
  subtotal REAL NOT NULL DEFAULT 0.00,
  orden INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS reportes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  fecha_desde TEXT DEFAULT NULL,
  fecha_hasta TEXT DEFAULT NULL,
  total_guias INTEGER NOT NULL DEFAULT 0,
  total_bultos INTEGER NOT NULL DEFAULT 0,
  valor_total REAL NOT NULL DEFAULT 0.00,
  formato TEXT NOT NULL CHECK(formato IN ('excel', 'pdf')),
  archivo_path TEXT DEFAULT NULL,
  filtros TEXT DEFAULT NULL,
  estado TEXT NOT NULL DEFAULT 'completado' CHECK(estado IN ('generando', 'completado', 'error')),
  creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER DEFAULT NULL REFERENCES usuarios(id) ON DELETE SET NULL,
  accion TEXT NOT NULL,
  tabla TEXT NOT NULL,
  modulo TEXT NOT NULL DEFAULT 'sistema',
  nivel TEXT NOT NULL DEFAULT 'INFO' CHECK(nivel IN ('INFO', 'WARNING', 'CRITICAL')),
  registro_id INTEGER DEFAULT NULL,
  detalle TEXT DEFAULT NULL,
  fecha TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS auth_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  failure_count INTEGER NOT NULL DEFAULT 0,
  last_failure_at TEXT DEFAULT NULL,
  lock_until TEXT DEFAULT NULL,
  last_success_at TEXT DEFAULT NULL,
  created_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_guias_estado ON guias(estado);
CREATE INDEX IF NOT EXISTS idx_guias_destino ON guias(destino_id);
CREATE INDEX IF NOT EXISTS idx_guias_origen ON guias(origen_id);
CREATE INDEX IF NOT EXISTS idx_guias_fecha ON guias(fecha_emision);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_lock_until ON auth_attempts(lock_until);

CREATE VIEW IF NOT EXISTS v_guias AS
SELECT
  g.id,
  g.nro_guia,
  g.origen_id,
  g.destino_id,
  g.fecha_emision,
  g.fecha_recojo,
  g.recepcionista,
  g.nro_item,
  g.valorizado,
  g.nro_bultos,
  g.total_bultos,
  g.peso_referencia,
  g.estado,
  g.motivo_anulacion,
  g.usuario_id,
  g.impreso_en,
  g.impreso_por_id,
  g.entregado_en,
  g.entregado_por_id,
  g.creado_en,
  g.actualizado_en,
  o.codigo AS origen_codigo,
  o.nombre AS origen_nombre,
  o.tipo AS origen_tipo,
  o.distrito AS origen_distrito,
  e.codigo AS destino_codigo,
  e.nombre AS destino_nombre,
  e.tipo AS destino_tipo,
  e.distrito AS destino_distrito,
  u.nombre_completo AS usuario_nombre,
  ui.nombre_completo AS impreso_por_nombre,
  ue.nombre_completo AS entregado_por_nombre
FROM guias g
JOIN origenes o ON o.id = g.origen_id
JOIN establecimientos e ON e.id = g.destino_id
JOIN usuarios u ON u.id = g.usuario_id
LEFT JOIN usuarios ui ON ui.id = g.impreso_por_id
LEFT JOIN usuarios ue ON ue.id = g.entregado_por_id;
