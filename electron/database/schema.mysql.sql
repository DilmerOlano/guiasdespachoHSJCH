CREATE DATABASE IF NOT EXISTS db_guias_hospital
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_guias_hospital;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP VIEW IF EXISTS v_guias;

DROP TABLE IF EXISTS auditoria;
DROP TABLE IF EXISTS reportes;
DROP TABLE IF EXISTS items_guia;
DROP TABLE IF EXISTS guias;
DROP TABLE IF EXISTS establecimientos;
DROP TABLE IF EXISTS origenes;
DROP TABLE IF EXISTS usuarios;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE usuarios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  nombre_completo VARCHAR(180) NOT NULL,
  rol ENUM('ADMIN', 'ASISTENTE') NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_username (username),
  KEY idx_usuarios_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE origenes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo VARCHAR(50) NOT NULL,
  nombre VARCHAR(180) NOT NULL,
  tipo ENUM('almacen', 'hospital', 'otro') NOT NULL,
  distrito VARCHAR(120) NOT NULL DEFAULT '',
  responsable VARCHAR(180) DEFAULT NULL,
  telefono VARCHAR(40) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_origenes_codigo (codigo),
  KEY idx_origenes_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE establecimientos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo VARCHAR(50) NOT NULL,
  nombre VARCHAR(180) NOT NULL,
  tipo ENUM('centro_salud', 'puesto_salud', 'hospital', 'almacen', 'otro') NOT NULL,
  distrito VARCHAR(120) NOT NULL DEFAULT 'Chincha',
  responsable VARCHAR(180) DEFAULT NULL,
  telefono VARCHAR(40) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_por BIGINT UNSIGNED DEFAULT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_establecimientos_codigo (codigo),
  KEY idx_establecimientos_activo (activo),
  KEY idx_establecimientos_tipo (tipo),
  KEY idx_establecimientos_creado_por (creado_por),
  CONSTRAINT fk_establecimientos_creado_por
    FOREIGN KEY (creado_por) REFERENCES usuarios(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE guias (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nro_guia VARCHAR(80) DEFAULT NULL,
  origen_id BIGINT UNSIGNED NOT NULL,
  destino_id BIGINT UNSIGNED NOT NULL,
  fecha_emision DATE NOT NULL,
  fecha_recojo DATE NOT NULL,
  recepcionista VARCHAR(180) DEFAULT NULL,
  nro_item INT NOT NULL DEFAULT 0,
  valorizado DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  nro_bultos INT NOT NULL DEFAULT 1,
  total_bultos INT NOT NULL DEFAULT 1,
  peso_referencia DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  estado ENUM('Registrada', 'Impresa', 'Entregada', 'Anulada') NOT NULL DEFAULT 'Registrada',
  motivo_anulacion TEXT DEFAULT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  impreso_en DATETIME DEFAULT NULL,
  impreso_por_id BIGINT UNSIGNED DEFAULT NULL,
  entregado_en DATETIME DEFAULT NULL,
  entregado_por_id BIGINT UNSIGNED DEFAULT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_guias_nro_guia (nro_guia),
  KEY idx_guias_estado (estado),
  KEY idx_guias_destino_id (destino_id),
  KEY idx_guias_origen_id (origen_id),
  KEY idx_guias_fecha_emision (fecha_emision),
  KEY idx_guias_usuario_id (usuario_id),
  KEY idx_guias_impreso_por_id (impreso_por_id),
  KEY idx_guias_entregado_por_id (entregado_por_id),
  CONSTRAINT fk_guias_origen
    FOREIGN KEY (origen_id) REFERENCES origenes(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_guias_destino
    FOREIGN KEY (destino_id) REFERENCES establecimientos(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_guias_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_guias_impreso_por
    FOREIGN KEY (impreso_por_id) REFERENCES usuarios(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT fk_guias_entregado_por
    FOREIGN KEY (entregado_por_id) REFERENCES usuarios(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE items_guia (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  guia_id BIGINT UNSIGNED NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  codigo_producto VARCHAR(100) DEFAULT NULL,
  categoria VARCHAR(120) DEFAULT NULL,
  cantidad_cajas INT NOT NULL DEFAULT 0,
  unidades_por_caja INT NOT NULL DEFAULT 1,
  cantidad DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  unidad VARCHAR(50) NOT NULL DEFAULT 'UND',
  precio_unitario DECIMAL(14,4) NOT NULL DEFAULT 0.0000,
  subtotal DECIMAL(14,2) DEFAULT 0.00,
  orden INT NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_items_guia_guia_id (guia_id),
  CONSTRAINT fk_items_guia_guia
    FOREIGN KEY (guia_id) REFERENCES guias(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reportes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  fecha_desde DATE DEFAULT NULL,
  fecha_hasta DATE DEFAULT NULL,
  total_guias INT NOT NULL DEFAULT 0,
  total_bultos INT NOT NULL DEFAULT 0,
  valor_total DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  formato ENUM('excel', 'pdf') NOT NULL,
  archivo_path VARCHAR(500) DEFAULT NULL,
  filtros LONGTEXT DEFAULT NULL,
  estado ENUM('generando', 'completado', 'error') NOT NULL DEFAULT 'completado',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_reportes_usuario_id (usuario_id),
  KEY idx_reportes_estado (estado),
  CONSTRAINT fk_reportes_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE auditoria (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED DEFAULT NULL,
  accion VARCHAR(80) NOT NULL,
  tabla VARCHAR(120) NOT NULL,
  modulo VARCHAR(80) NOT NULL DEFAULT 'sistema',
  nivel ENUM('INFO', 'WARNING', 'CRITICAL') NOT NULL DEFAULT 'INFO',
  registro_id BIGINT UNSIGNED DEFAULT NULL,
  detalle LONGTEXT DEFAULT NULL,
  ip_maquina VARCHAR(120) DEFAULT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_auditoria_usuario_id (usuario_id),
  KEY idx_auditoria_tabla (tabla),
  KEY idx_auditoria_modulo (modulo),
  KEY idx_auditoria_nivel (nivel),
  KEY idx_auditoria_fecha (fecha),
  CONSTRAINT fk_auditoria_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE auth_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(100) NOT NULL,
  failure_count INT NOT NULL DEFAULT 0,
  last_failure_at DATETIME DEFAULT NULL,
  lock_until DATETIME DEFAULT NULL,
  last_success_at DATETIME DEFAULT NULL,
  created_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_auth_attempts_username (username),
  KEY idx_auth_attempts_lock_until (lock_until)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE OR REPLACE VIEW v_guias AS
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
INNER JOIN origenes o ON o.id = g.origen_id
INNER JOIN establecimientos e ON e.id = g.destino_id
INNER JOIN usuarios u ON u.id = g.usuario_id
LEFT JOIN usuarios ui ON ui.id = g.impreso_por_id
LEFT JOIN usuarios ue ON ue.id = g.entregado_por_id;

INSERT INTO usuarios (username, password_hash, must_change_password, nombre_completo, rol, activo)
VALUES
  ('admin', '$2a$10$w14fuoXsSxc8bzzVhE4qEekoSd8wWvBMOWzyOmpo5gGfM5LYiZVTa', 1, 'Administrador del Sistema', 'ADMIN', 1),
  ('asistente', '$2a$10$w14fuoXsSxc8bzzVhE4qEekoSd8wWvBMOWzyOmpo5gGfM5LYiZVTa', 1, 'Asistente de Farmacia', 'ASISTENTE', 1);

INSERT INTO origenes (codigo, nombre, tipo, distrito, responsable, telefono, activo)
VALUES
  ('ALM-ICA-02', 'ALM. ANEXO ICA 02', 'almacen', 'Chincha', 'Farmacia Central', '000000000', 1),
  ('HSJ-01', 'Hospital San Jose', 'hospital', 'Chincha', 'Almacen Principal', '000000001', 1);

INSERT INTO establecimientos (codigo, nombre, tipo, distrito, responsable, telefono, activo, creado_por)
VALUES
  ('03415', 'C.S. Alto Laran', 'centro_salud', 'Chincha', 'Encargado C.S. Alto Laran', '+51900000001', 1, 1),
  ('03416', 'C.S. Chincha Baja', 'centro_salud', 'Chincha', 'Encargado C.S. Chincha Baja', '+51900000002', 1, 1),
  ('03417', 'C.S. El Carmen', 'centro_salud', 'Chincha', 'Encargado C.S. El Carmen', '+51900000003', 1, 1),
  ('03418', 'C.S. Grocio Prado', 'centro_salud', 'Chincha', 'Encargado C.S. Grocio Prado', '+51900000004', 1, 1),
  ('03419', 'C.S. Pueblo Nuevo', 'centro_salud', 'Chincha', 'Encargado C.S. Pueblo Nuevo', '+51900000005', 1, 1),
  ('03420', 'C.S. Sunampe', 'centro_salud', 'Chincha', 'Encargado C.S. Sunampe', '+51900000006', 1, 1),
  ('03422', 'P.S. Condorillo Alto', 'puesto_salud', 'Chincha', 'Encargado P.S. Condorillo Alto', '+51900000007', 1, 1),
  ('03423', 'P.S. Aylloque', 'puesto_salud', 'Chincha', 'Encargado P.S. Aylloque', '+51900000008', 1, 1),
  ('03424', 'P.S. Huachinga', 'puesto_salud', 'Chincha', 'Encargado P.S. Huachinga', '+51900000009', 1, 1),
  ('03425', 'P.S. Chavin', 'puesto_salud', 'Chincha', 'Encargado P.S. Chavin', '+51900000010', 1, 1),
  ('03426', 'P.S. Santa Rosa', 'puesto_salud', 'Chincha', 'Encargado P.S. Santa Rosa', '+51900000011', 1, 1),
  ('03427', 'P.S. Lurinchincha', 'puesto_salud', 'Chincha', 'Encargado P.S. Lurinchincha', '+51900000012', 1, 1),
  ('03428', 'P.S. Hoja Redonda', 'puesto_salud', 'Chincha', 'Encargado P.S. Hoja Redonda', '+51900000013', 1, 1),
  ('03429', 'P.S. Wiracocha', 'puesto_salud', 'Chincha', 'Encargado P.S. Wiracocha', '+51900000014', 1, 1),
  ('03430', 'P.S. San Jose', 'puesto_salud', 'Chincha', 'Encargado P.S. San Jose', '+51900000015', 1, 1),
  ('03431', 'P.S. Topara', 'puesto_salud', 'Chincha', 'Encargado P.S. Topara', '+51900000016', 1, 1),
  ('03432', 'P.S. Balconcito', 'puesto_salud', 'Chincha', 'Encargado P.S. Balconcito', '+51900000017', 1, 1),
  ('03433', 'C.S. San Isidro', 'centro_salud', 'Chincha', 'Encargado C.S. San Isidro', '+51900000018', 1, 1),
  ('03434', 'P.S. Los Alamos', 'puesto_salud', 'Chincha', 'Encargado P.S. Los Alamos', '+51900000019', 1, 1),
  ('03435', 'C.S. El Salvador', 'centro_salud', 'Chincha', 'Encargado C.S. El Salvador', '+51900000020', 1, 1),
  ('03436', 'P.S. San Juan de Yanac', 'puesto_salud', 'Chincha', 'Encargado P.S. San Juan de Yanac', '+51900000021', 1, 1),
  ('03437', 'P.S. Huañupiza', 'puesto_salud', 'Chincha', 'Encargado P.S. Huañupiza', '+51900000022', 1, 1),
  ('03438', 'P.S. San Pedro de Huacarpana', 'puesto_salud', 'Chincha', 'Encargado P.S. San Pedro de Huacarpana', '+51900000023', 1, 1),
  ('03439', 'P.S. Liscay', 'puesto_salud', 'Chincha', 'Encargado P.S. Liscay', '+51900000024', 1, 1),
  ('03440', 'P.S. Bellavista', 'puesto_salud', 'Chincha', 'Encargado P.S. Bellavista', '+51900000025', 1, 1),
  ('03441', 'P.S. Vista Alegre', 'puesto_salud', 'Chincha', 'Encargado P.S. Vista Alegre', '+51900000026', 1, 1),
  ('03442', 'P.S. San Agustin', 'puesto_salud', 'Chincha', 'Encargado P.S. San Agustin', '+51900000027', 1, 1),
  ('07015', 'P.S. Cruz Blanca', 'puesto_salud', 'Chincha', 'Encargado P.S. Cruz Blanca', '+51900000028', 1, 1),
  ('24769', 'C.S. Tambo de Mora', 'centro_salud', 'Chincha', 'Encargado C.S. Tambo de Mora', '+51900000029', 1, 1),
  ('27199', 'C.S.M.C. Nuevo Horizonte', 'centro_salud', 'Chincha', 'Encargado C.S.M.C. Nuevo Horizonte', '+51900000030', 1, 1);
