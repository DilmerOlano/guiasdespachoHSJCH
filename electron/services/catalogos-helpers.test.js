import { describe, expect, it } from "vitest";

const { normalizePeruMobile } = require("./catalogos-helpers");

describe("catalogos-helpers", () => {
  it("normaliza telefonos peruanos locales e internacionales", () => {
    expect(normalizePeruMobile("987654321")).toBe("+51987654321");
    expect(normalizePeruMobile("+51 987 654 321")).toBe("+51987654321");
  });

  it("rechaza telefonos que no cumplen el formato movil esperado", () => {
    expect(() => normalizePeruMobile("12345678")).toThrow("El telefono debe tener 9 digitos");
    expect(() => normalizePeruMobile("887654321")).toThrow("El telefono debe tener 9 digitos");
  });
});
