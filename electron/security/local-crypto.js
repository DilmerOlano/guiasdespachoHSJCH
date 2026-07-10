const crypto = require("crypto");
const { getEnv } = require("../config/env");

const ENCRYPTED_BINARY_HEADER = Buffer.from("HSJCHENC1");
const ENCRYPTED_JSON_VERSION = 1;
const DEFAULT_WEAK_KEYS = new Set(["", "hsjch_local_key", "change_me_in_production"]);

function readSecret() {
  return (
    getEnv("LOCAL_DATA_ENCRYPTION_KEY", "") ||
    getEnv("SESSION_ENCRYPT_KEY", "")
  );
}

function warnIfWeakSecret(secret) {
  const weak = DEFAULT_WEAK_KEYS.has(String(secret || "").trim()) || String(secret || "").trim().length < 32;
  if (weak) {
    console.warn(
      "[security] LOCAL_DATA_ENCRYPTION_KEY es debil o no esta configurada. " +
      "Configura un secreto aleatorio largo antes de usar el sistema en produccion."
    );
  }
}

function deriveKey(secret) {
  const normalizedSecret = String(secret || "");
  warnIfWeakSecret(normalizedSecret);
  return crypto.pbkdf2Sync(normalizedSecret || "hsjch_fallback_local_key", "hsjch-local-data", 120000, 32, "sha256");
}

function encryptBinary(bufferLike) {
  const data = Buffer.isBuffer(bufferLike) ? bufferLike : Buffer.from(bufferLike);
  const key = deriveKey(readSecret());
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([ENCRYPTED_BINARY_HEADER, iv, tag, encrypted]);
}

function decryptBinary(bufferLike) {
  const data = Buffer.isBuffer(bufferLike) ? bufferLike : Buffer.from(bufferLike);
  if (!isEncryptedBinary(data)) {
    return data;
  }

  const key = deriveKey(readSecret());
  const offset = ENCRYPTED_BINARY_HEADER.length;
  const iv = data.subarray(offset, offset + 12);
  const tag = data.subarray(offset + 12, offset + 28);
  const ciphertext = data.subarray(offset + 28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function isEncryptedBinary(bufferLike) {
  const data = Buffer.isBuffer(bufferLike) ? bufferLike : Buffer.from(bufferLike);
  if (data.length < ENCRYPTED_BINARY_HEADER.length) return false;
  return data.subarray(0, ENCRYPTED_BINARY_HEADER.length).equals(ENCRYPTED_BINARY_HEADER);
}

function encryptJson(value) {
  const key = deriveKey(readSecret());
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(value), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return JSON.stringify({
    version: ENCRYPTED_JSON_VERSION,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64")
  });
}

function decryptJson(serialized) {
  const parsed = JSON.parse(serialized);
  if (!parsed || parsed.version !== ENCRYPTED_JSON_VERSION || !parsed.iv || !parsed.tag || !parsed.data) {
    return JSON.parse(serialized);
  }

  const key = deriveKey(readSecret());
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(parsed.iv, "base64"));
  decipher.setAuthTag(Buffer.from(parsed.tag, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(parsed.data, "base64")),
    decipher.final()
  ]);

  return JSON.parse(decrypted.toString("utf8"));
}

function isEncryptedJson(serialized) {
  try {
    const parsed = JSON.parse(serialized);
    return Boolean(parsed && parsed.version === ENCRYPTED_JSON_VERSION && parsed.iv && parsed.tag && parsed.data);
  } catch {
    return false;
  }
}

module.exports = {
  decryptBinary,
  decryptJson,
  encryptBinary,
  encryptJson,
  isEncryptedBinary,
  isEncryptedJson
};
