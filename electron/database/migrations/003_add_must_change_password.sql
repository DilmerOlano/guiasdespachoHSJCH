ALTER TABLE usuarios ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0 CHECK(must_change_password IN (0, 1));

UPDATE usuarios
SET must_change_password = 1
WHERE username IN ('admin', 'asistente');
