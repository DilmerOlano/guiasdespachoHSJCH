const { getEnv, loadEnvFile } = require("../config/env");

const MIN_SECRET_LENGTH = 32;
const WEAK_SECRET_VALUES = new Set([
  "",
  "change_me_in_production",
  "change_me_in_production_with_a_long_random_secret_32_chars_min",
  "change_me_in_production_with_a_different_long_random_secret_32_chars_min",
  "hsjch_local_key",
  "hsjch_fallback_local_key"
]);

function isProductionRuntime() {
  const nodeEnv = String(getEnv("NODE_ENV", process.env.NODE_ENV || "development")).trim().toLowerCase();
  return nodeEnv === "production";
}

function isTruthy(value) {
  return ["1", "true", "yes", "on"].includes(String(value || "").trim().toLowerCase());
}

function isWeakSecret(secret) {
  const normalized = String(secret || "").trim();
  return normalized.length < MIN_SECRET_LENGTH || WEAK_SECRET_VALUES.has(normalized) || normalized.startsWith("change_me");
}

function validateProductionSecurity() {
  loadEnvFile();

  if (!isProductionRuntime()) {
    return;
  }

  if (isTruthy(getEnv("ALLOW_INSECURE_PRODUCTION", "false"))) {
    console.warn("[security] ALLOW_INSECURE_PRODUCTION=true habilitado. Validaciones estrictas omitidas.");
    return;
  }

  const issues = [];
  const sessionKey = getEnv("SESSION_ENCRYPT_KEY", "");
  const localDataKey = getEnv("LOCAL_DATA_ENCRYPTION_KEY", "");
  const mysqlSyncEnabled = !["0", "false", "no", "off"].includes(String(getEnv("MYSQL_SYNC_ENABLED", "true")).trim().toLowerCase());
  const mysqlUser = String(getEnv("MYSQL_USER", "")).trim().toLowerCase();
  const mysqlPassword = getEnv("MYSQL_PASSWORD", "");

  if (isWeakSecret(sessionKey)) {
    issues.push("SESSION_ENCRYPT_KEY no cumple el minimo de seguridad requerido para produccion.");
  }

  if (isWeakSecret(localDataKey)) {
    issues.push("LOCAL_DATA_ENCRYPTION_KEY no cumple el minimo de seguridad requerido para produccion.");
  }

  if (mysqlSyncEnabled) {
    if (!mysqlUser || mysqlUser === "root") {
      issues.push("MYSQL_USER no debe usar una cuenta privilegiada como root en produccion.");
    }

    if (!mysqlPassword || mysqlPassword.trim().length < 12 || mysqlPassword === "change_me_in_production") {
      issues.push("MYSQL_PASSWORD debe configurarse con una clave robusta para produccion.");
    }
  }

  if (issues.length) {
    throw new Error(
      `Configuracion insegura para produccion:\n- ${issues.join("\n- ")}\n` +
      "Actualiza el archivo .env antes de distribuir el sistema."
    );
  }
}

module.exports = { validateProductionSecurity };
