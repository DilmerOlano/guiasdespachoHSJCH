import { describe, expect, it } from "vitest";

const {
  PASSWORD_MIN_LENGTH,
  ensurePasswordChanged,
  ensureStrongPassword,
  sanitizeSensitiveUserPayload
} = require("./password-policy");

describe("password-policy", () => {
  it("acepta una contrasena fuerte que no reutiliza datos del usuario", () => {
    expect(() =>
      ensureStrongPassword("ClaveSegura!2026", {
        username: "mrojas",
        nombreCompleto: "Maria Rojas"
      })
    ).not.toThrow();
  });

  it("rechaza contrasenas menores al minimo requerido", () => {
    expect(() => ensureStrongPassword("Corta1!", {})).toThrow(
      `La contrasena debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`
    );
  });

  it("rechaza contrasenas con fragmentos del usuario o nombre", () => {
    expect(() =>
      ensureStrongPassword("Maria2026!Segura", {
        username: "mrojas",
        nombreCompleto: "Maria Rojas"
      })
    ).toThrow("La contrasena no debe contener partes del nombre o usuario.");
  });

  it("rechaza reutilizar la contrasena actual", async () => {
    const bcrypt = require("bcryptjs");
    const currentHash = await bcrypt.hash("AnteriorSegura!2025", 10);

    await expect(
      ensurePasswordChanged("AnteriorSegura!2025", currentHash)
    ).rejects.toThrow("La nueva contrasena debe ser diferente a la actual.");
  });

  it("remueve credenciales sensibles del payload", () => {
    expect(
      sanitizeSensitiveUserPayload({
        username: "admin",
        password: "secret",
        currentPassword: "old",
        newPassword: "new",
        rol: "admin"
      })
    ).toEqual({
      username: "admin",
      rol: "admin"
    });
  });
});
