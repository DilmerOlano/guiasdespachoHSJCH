const bcrypt = require("bcryptjs");

const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_REQUIREMENTS_TEXT =
  "Minimo 12 caracteres, con mayuscula, minuscula, numero, simbolo y sin espacios.";

function normalizeWords(value = "") {
  return String(value)
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function ensureStrongPassword(password = "", { username = "", nombreCompleto = "" } = {}) {
  const value = String(password || "");

  if (value.length < PASSWORD_MIN_LENGTH) {
    throw new Error(`La contrasena debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`);
  }
  if (/\s/.test(value)) {
    throw new Error("La contrasena no debe contener espacios.");
  }
  if (!/[a-z]/.test(value)) {
    throw new Error("La contrasena debe incluir al menos una minuscula.");
  }
  if (!/[A-Z]/.test(value)) {
    throw new Error("La contrasena debe incluir al menos una mayuscula.");
  }
  if (!/\d/.test(value)) {
    throw new Error("La contrasena debe incluir al menos un numero.");
  }
  if (!/[^A-Za-z0-9]/.test(value)) {
    throw new Error("La contrasena debe incluir al menos un simbolo.");
  }

  const lowered = value.toLowerCase();
  const blockedFragments = new Set([
    ...normalizeWords(username),
    ...normalizeWords(nombreCompleto)
  ]);

  for (const fragment of blockedFragments) {
    if (fragment.length >= 3 && lowered.includes(fragment)) {
      throw new Error("La contrasena no debe contener partes del nombre o usuario.");
    }
  }
}

async function ensurePasswordChanged(password = "", currentPasswordHash = "") {
  if (!currentPasswordHash) return;
  const samePassword = await bcrypt.compare(String(password || ""), currentPasswordHash);
  if (samePassword) {
    throw new Error("La nueva contrasena debe ser diferente a la actual.");
  }
}

function sanitizeSensitiveUserPayload(payload = {}) {
  const sanitized = { ...payload };
  delete sanitized.password;
  delete sanitized.currentPassword;
  delete sanitized.newPassword;
  return sanitized;
}

module.exports = {
  PASSWORD_MIN_LENGTH,
  PASSWORD_REQUIREMENTS_TEXT,
  ensurePasswordChanged,
  ensureStrongPassword,
  sanitizeSensitiveUserPayload
};
