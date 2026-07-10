async function runAlterIgnore(connection, sql) {
  try {
    await connection.query(sql);
  } catch (error) {
    const message = String(error?.message || error?.sqlMessage || "");
    const isKnownConflict =
      error?.code === "ER_DUP_FIELDNAME" ||
      error?.code === "ER_DUP_KEYNAME" ||
      /Duplicate column name/i.test(message) ||
      /Duplicate key name/i.test(message);

    if (!isKnownConflict) {
      throw error;
    }
  }
}

async function ensureMysqlSecuritySchema(connection) {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS auth_attempts (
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await runAlterIgnore(
    connection,
    "ALTER TABLE usuarios ADD COLUMN must_change_password TINYINT(1) NOT NULL DEFAULT 0 AFTER password_hash"
  );
  await connection.query(`
    UPDATE usuarios
    SET must_change_password = 0
  `);
  await runAlterIgnore(connection, "ALTER TABLE auditoria ADD COLUMN modulo VARCHAR(80) NOT NULL DEFAULT 'sistema' AFTER tabla");
  await runAlterIgnore(connection, "ALTER TABLE auditoria ADD COLUMN nivel ENUM('INFO', 'WARNING', 'CRITICAL') NOT NULL DEFAULT 'INFO' AFTER modulo");
  await runAlterIgnore(connection, "ALTER TABLE auditoria ADD KEY idx_auditoria_modulo (modulo)");
  await runAlterIgnore(connection, "ALTER TABLE auditoria ADD KEY idx_auditoria_nivel (nivel)");
  await runAlterIgnore(connection, "ALTER TABLE items_guia ADD COLUMN categoria VARCHAR(120) DEFAULT NULL AFTER codigo_producto");
}

module.exports = { ensureMysqlSecuritySchema };
