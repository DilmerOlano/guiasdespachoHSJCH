/**
 * @vitest-environment node
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auditLogMock = vi.fn();
describe("catalogos.service integration", () => {
  let integrationDb;
  let catalogosService;
  let statement;

  beforeEach(async () => {
    vi.resetModules();
    auditLogMock.mockReset();

    const { createIntegrationDb } = await import("./test-helpers/integration-db.js");
    integrationDb = await createIntegrationDb();
    statement = integrationDb.statement;

    statement(
      `
        INSERT INTO usuarios (id, username, password_hash, must_change_password, nombre_completo, rol, activo)
        VALUES (1, 'admin', 'hash', 0, 'Administrador', 'ADMIN', 1)
      `
    ).run();

    const { createCatalogosService } = await import("./catalogos.service");

    catalogosService = createCatalogosService({
      authz: {
        currentSession: () => ({ id: 1, rol: "ADMIN", username: "admin" }),
        requireAdmin: () => ({ id: 1, rol: "ADMIN", username: "admin" }),
        requireSession: () => ({ id: 1, rol: "ADMIN", username: "admin" })
      },
      audit: {
        log: auditLogMock
      },
      dbStatement: statement,
      write: {
        execute: async (sql, params = []) => {
          const db = integrationDb.db;
          db.run(sql, params);
          const row = db.exec("SELECT last_insert_rowid() AS id");
          return { insertId: row[0]?.values?.[0]?.[0] || 0 };
        },
        refreshLocalCache: async () => ({ ok: true, skipped: true })
      },
      sync: {
        syncMysqlToLocal: async () => ({ ok: false, skipped: true })
      }
    });
  });

  afterEach(() => {
    integrationDb?.cleanup();
    integrationDb = null;
    statement = null;
    vi.resetModules();
  });

  it("crea un origen y luego lo obtiene desde la base local", async () => {
    const response = await catalogosService.crearOrigen({
      codigo: "ORI-001",
      nombre: "Almacen Central",
      tipo: "almacen",
      distrito: "Chincha",
      responsable: "Farmacia",
      telefono: "987654321",
      activo: true
    });

    expect(response.ok).toBe(true);
    expect(response.data).toMatchObject({
      codigo: "ORI-001",
      nombre: "Almacen Central",
      tipo: "almacen",
      telefono: "+51987654321",
      activo: 1
    });

    const persisted = statement("SELECT * FROM origenes WHERE codigo = ?").get("ORI-001");
    expect(persisted).toMatchObject({
      nombre: "Almacen Central",
      telefono: "+51987654321"
    });
    expect(auditLogMock).toHaveBeenCalled();
  });

  it("actualiza y desactiva un destino persistiendo cambios", async () => {
    statement(
      `
        INSERT INTO establecimientos (id, codigo, nombre, tipo, distrito, responsable, telefono, activo, creado_por)
        VALUES (10, 'DST-001', 'Centro Base', 'centro_salud', 'Chincha', 'Jefe', '+51911111111', 1, 1)
      `
    ).run();

    const updated = await catalogosService.actualizarDestino({
      id: 10,
      codigo: "DST-001",
      nombre: "Centro Actualizado",
      tipo: "centro_salud",
      distrito: "Pueblo Nuevo",
      responsable: "Nuevo Responsable",
      telefono: "999888777",
      activo: true
    });

    expect(updated.data).toMatchObject({
      id: 10,
      nombre: "Centro Actualizado",
      distrito: "Pueblo Nuevo",
      telefono: "+51999888777"
    });

    await catalogosService.toggleDestino(10);

    const persisted = statement("SELECT * FROM establecimientos WHERE id = ?").get(10);
    expect(Number(persisted.activo)).toBe(0);
  });

  it("impide duplicar codigos de origen", async () => {
    statement(
      `
        INSERT INTO origenes (codigo, nombre, tipo, distrito, responsable, telefono, activo)
        VALUES ('ORI-001', 'Origen Inicial', 'almacen', 'Chincha', 'Resp', '+51911111111', 1)
      `
    ).run();

    await expect(
      catalogosService.crearOrigen({
        codigo: "ORI-001",
        nombre: "Origen Duplicado",
        tipo: "almacen",
        distrito: "Chincha",
        responsable: "Resp 2",
        telefono: "987654321",
        activo: true
      })
    ).rejects.toThrow("El codigo ya existe");
  });

  it("elimina un origen no referenciado y lo remueve de la base local", async () => {
    statement(
      `
        INSERT INTO origenes (id, codigo, nombre, tipo, distrito, responsable, telefono, activo)
        VALUES (20, 'ORI-020', 'Origen Libre', 'almacen', 'Chincha', 'Resp', '+51911111111', 1)
      `
    ).run();

    const response = await catalogosService.eliminarOrigen(20);

    expect(response).toEqual({ ok: true });
    expect(statement("SELECT * FROM origenes WHERE id = ?").get(20)).toBeUndefined();
  });
});
