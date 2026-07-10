const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { getDatabasePath, statement, saveDb } = require("./connection");

const LEGACY_DEFAULT_PASSWORD = "Admin2026!";

function generatedPasswordsPath() {
  const dbPath = getDatabasePath();
  return path.join(path.dirname(dbPath), "seed-passwords.json");
}

function loadGeneratedPasswords() {
  const filePath = generatedPasswordsPath();
  if (!fs.existsSync(filePath)) return {};

  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return {};
  }
}

function saveGeneratedPasswords(passwords) {
  const filePath = generatedPasswordsPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(passwords, null, 2), "utf8");
}

function buildStrongSeedPassword() {
  return `${crypto.randomBytes(6).toString("base64url")}!A9`;
}

function resolveSeedPassword(username) {
  const envKey = username === "admin" ? "DEFAULT_ADMIN_PASSWORD" : "DEFAULT_ASISTENTE_PASSWORD";
  if (process.env[envKey]) {
    return process.env[envKey];
  }

  const current = loadGeneratedPasswords();
  if (!current[username]) {
    current[username] = buildStrongSeedPassword();
    saveGeneratedPasswords(current);
  }
  return current[username];
}

function ensureUser(username, passwordHash, nombreCompleto, rol, plainPassword) {
  const existing = statement("SELECT id, password_hash, must_change_password FROM usuarios WHERE username = ? COLLATE NOCASE").get(username);
  if (existing) {
    if (Number(existing.must_change_password || 0) !== 0) {
      statement("UPDATE usuarios SET must_change_password = 0 WHERE id = ?").run(existing.id);
    }
    return existing.id;
  }

  return statement(
    `
      INSERT INTO usuarios (username, password_hash, must_change_password, nombre_completo, rol)
      VALUES (?, ?, 0, ?, ?)
    `
  ).run(username, passwordHash, nombreCompleto, rol).lastInsertRowid;
}

function ensureOrigen(codigo, nombre, tipo, distrito, responsable, telefono) {
  const existing = statement("SELECT id FROM origenes WHERE codigo = ? COLLATE NOCASE").get(codigo);
  if (existing) return existing.id;

  return statement(
    `
      INSERT INTO origenes (codigo, nombre, tipo, distrito, responsable, telefono)
      VALUES (?, ?, ?, ?, ?, ?)
    `
  ).run(codigo, nombre, tipo, distrito, responsable, telefono).lastInsertRowid;
}

function ensureDestino(codigo, nombre, tipo, distrito, responsable, telefono, creadoPor = 1) {
  const existing = statement("SELECT id FROM establecimientos WHERE codigo = ? COLLATE NOCASE").get(codigo);
  if (existing) {
    statement(
      `
        UPDATE establecimientos
        SET nombre = ?, tipo = ?, distrito = ?, responsable = ?, telefono = ?, activo = 1, creado_por = COALESCE(creado_por, ?)
        WHERE id = ?
      `
    ).run(nombre, tipo, distrito, responsable, telefono, creadoPor, existing.id);
    return existing.id;
  }

  return statement(
    `
      INSERT INTO establecimientos (codigo, nombre, tipo, distrito, responsable, telefono, activo, creado_por)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `
  ).run(codigo, nombre, tipo, distrito, responsable, telefono, 1, creadoPor).lastInsertRowid;
}

async function seedDatabase() {
  const adminPassword = resolveSeedPassword("admin");
  const assistantPassword = resolveSeedPassword("asistente");
  const adminHash = bcrypt.hashSync(adminPassword, 10);
  const assistantHash = bcrypt.hashSync(assistantPassword, 10);
  const adminId = ensureUser("admin", adminHash, "Administrador del Sistema", "ADMIN", adminPassword);
  ensureUser("asistente", assistantHash, "Asistente de Farmacia", "ASISTENTE", assistantPassword);

  ensureOrigen("ALM-ICA-02", "ALM. ANEXO ICA 02", "almacen", "Chincha", "Farmacia Central", "000000000");
  ensureOrigen("HSJ-01", "Hospital San Jose", "hospital", "Chincha", "Almacen Principal", "000000001");

  const destinos = [
    ["03415", "C.S. Alto Laran", "centro_salud"],
    ["03416", "C.S. Chincha Baja", "centro_salud"],
    ["03417", "C.S. El Carmen", "centro_salud"],
    ["03418", "C.S. Grocio Prado", "centro_salud"],
    ["03419", "C.S. Pueblo Nuevo", "centro_salud"],
    ["03420", "C.S. Sunampe", "centro_salud"],
    ["03422", "P.S. Condorillo Alto", "puesto_salud"],
    ["03423", "P.S. Aylloque", "puesto_salud"],
    ["03424", "P.S. Huachinga", "puesto_salud"],
    ["03425", "P.S. Chavin", "puesto_salud"],
    ["03426", "P.S. Santa Rosa", "puesto_salud"],
    ["03427", "P.S. Lurinchincha", "puesto_salud"],
    ["03428", "P.S. Hoja Redonda", "puesto_salud"],
    ["03429", "P.S. Wiracocha", "puesto_salud"],
    ["03430", "P.S. San Jose", "puesto_salud"],
    ["03431", "P.S. Topara", "puesto_salud"],
    ["03432", "P.S. Balconcito", "puesto_salud"],
    ["03433", "C.S. San Isidro", "centro_salud"],
    ["03434", "P.S. Los Alamos", "puesto_salud"],
    ["03435", "C.S. El Salvador", "centro_salud"],
    ["03436", "P.S. San Juan de Yanac", "puesto_salud"],
    ["03437", "P.S. Huañupiza", "puesto_salud"],
    ["03438", "P.S. San Pedro de Huacarpana", "puesto_salud"],
    ["03439", "P.S. Liscay", "puesto_salud"],
    ["03440", "P.S. Bellavista", "puesto_salud"],
    ["03441", "P.S. Vista Alegre", "puesto_salud"],
    ["03442", "P.S. San Agustin", "puesto_salud"],
    ["07015", "P.S. Cruz Blanca", "puesto_salud"],
    ["24769", "C.S. Tambo de Mora", "centro_salud"],
    ["27199", "C.S.M.C. Nuevo Horizonte", "centro_salud"]
  ];

  destinos.forEach(([codigo, nombre, tipo]) => {
    ensureDestino(codigo, nombre, tipo, "Chincha", `Encargado ${nombre}`, "+51900000999", adminId);
  });

  saveDb();
}

module.exports = { seedDatabase };
