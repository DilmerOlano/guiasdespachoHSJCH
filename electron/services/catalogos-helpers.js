function normalizePeruMobile(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const localNumber = digits.startsWith("51") && digits.length > 9 ? digits.slice(2) : digits;
  if (!/^9\d{8}$/.test(localNumber)) {
    throw new Error("El telefono debe tener 9 digitos");
  }
  return `+51${localNumber}`;
}

module.exports = { normalizePeruMobile };
