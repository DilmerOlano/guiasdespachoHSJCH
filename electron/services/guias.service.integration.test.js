/**
 * @vitest-environment node
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auditLogMock = vi.fn();

describe("guias.service integration", () => {
  let integrationDb;
  let guiasService;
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
    statement(
      `
        INSERT INTO origenes (id, codigo, nombre, tipo, distrito, responsable, telefono, activo)
        VALUES (1, 'ORI-001', 'Almacen Central', 'almacen', 'Chincha', 'Farmacia', '+51911111111', 1)
      `
    ).run();
    statement(
      `
        INSERT INTO establecimientos (id, codigo, nombre, tipo, distrito, responsable, telefono, activo, creado_por)
        VALUES (2, 'DST-001', 'Centro Salud Uno', 'centro_salud', 'Chincha', 'Responsable', '+51922222222', 1, 1)
      `
    ).run();

    const { createGuiasService } = await import("./guias.service");

    guiasService = createGuiasService({
      authz: {
        currentSession: () => ({ id: 1, rol: "ADMIN", username: "admin" }),
        requireAdmin: () => ({ id: 1, rol: "ADMIN", username: "admin" }),
        requireSession: () => ({ id: 1, rol: "ADMIN", username: "admin" }),
        canOperateGuides: () => ({ id: 1, rol: "ADMIN", username: "admin" })
      },
      audit: {
        log: auditLogMock
      },
      dbStatement: statement,
      pdf: {
        generarGuia: vi.fn(async () => "C:/temp/guia-test.pdf")
      },
      write: {
        execute: async (sql, params = []) => {
          const db = integrationDb.db;
          db.run(sql, params);
          const row = db.exec("SELECT last_insert_rowid() AS id");
          return { insertId: row[0]?.values?.[0]?.[0] || 0 };
        },
        refreshLocalCache: async () => ({ ok: true, skipped: true }),
        withTransaction: async (work) =>
          work({
            execute: async (sql, params = []) => {
              const db = integrationDb.db;
              db.run(sql, params);
              const row = db.exec("SELECT last_insert_rowid() AS id");
              return [{ insertId: row[0]?.values?.[0]?.[0] || 0 }];
            }
          })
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

  it("crea una guia con items y la persiste con su valorizado", async () => {
    const response = await guiasService.crear({
      nro_guia: "G-001",
      origen_id: 1,
      destino_id: 2,
      fecha_emision: "2026-07-09",
      fecha_recojo: "2026-07-10",
      recepcionista: "Ana Perez",
      nro_bultos: 3,
      total_bultos: 3,
      peso_referencia: 12.5,
      items: [
        {
          descripcion: "Guantes",
          categoria: "Insumos",
          cantidad_cajas: 2,
          unidades_por_caja: 10,
          precio_unitario: 3
        },
        {
          descripcion: "Mascarillas",
          categoria: "Proteccion",
          cantidad_cajas: 1,
          unidades_por_caja: 20,
          precio_unitario: 1.5
        }
      ]
    });

    expect(response.ok).toBe(true);
    expect(response.data).toMatchObject({
      nro_guia: "G-001",
      estado: "Registrada",
      nro_item: 2,
      valorizado: 90
    });
    expect(response.data.items).toHaveLength(2);

    const persistedGuide = statement("SELECT * FROM guias WHERE nro_guia = ?").get("G-001");
    const persistedItems = statement("SELECT * FROM items_guia WHERE guia_id = ? ORDER BY orden").all(persistedGuide.id);
    expect(Number(persistedGuide.valorizado)).toBe(90);
    expect(persistedItems).toHaveLength(2);
    expect(auditLogMock).toHaveBeenCalled();
  });

  it("actualiza una guia existente y reemplaza sus items", async () => {
    const created = await guiasService.crear({
      nro_guia: "G-002",
      origen_id: 1,
      destino_id: 2,
      fecha_emision: "2026-07-09",
      fecha_recojo: "2026-07-10",
      recepcionista: "Ana Perez",
      nro_bultos: 1,
      total_bultos: 1,
      peso_referencia: 5,
      items: [
        {
          descripcion: "Suero",
          categoria: "Farmacia",
          cantidad_cajas: 1,
          unidades_por_caja: 10,
          precio_unitario: 2
        }
      ]
    });

    const updated = await guiasService.actualizar({
      id: created.data.id,
      nro_guia: "G-002-A",
      origen_id: 1,
      destino_id: 2,
      fecha_emision: "2026-07-09",
      fecha_recojo: "2026-07-11",
      recepcionista: "Luis Rojas",
      nro_bultos: 2,
      total_bultos: 2,
      peso_referencia: 8,
      items: [
        {
          descripcion: "Suero",
          categoria: "Farmacia",
          cantidad_cajas: 2,
          unidades_por_caja: 10,
          precio_unitario: 2
        }
      ]
    });

    expect(updated.data).toMatchObject({
      nro_guia: "G-002-A",
      recepcionista: "Luis Rojas",
      total_bultos: 2,
      valorizado: 40
    });

    const persistedItems = statement("SELECT * FROM items_guia WHERE guia_id = ? ORDER BY orden").all(created.data.id);
    expect(persistedItems).toHaveLength(1);
    expect(Number(persistedItems[0].cantidad)).toBe(20);
  });

  it("solo permite entregar una guia impresa", async () => {
    const created = await guiasService.crear({
      nro_guia: "G-003",
      origen_id: 1,
      destino_id: 2,
      fecha_emision: "2026-07-09",
      fecha_recojo: "2026-07-10",
      recepcionista: "Marta Diaz",
      nro_bultos: 1,
      total_bultos: 1,
      peso_referencia: 3,
      items: [
        {
          descripcion: "Jeringas",
          categoria: "Insumos",
          cantidad_cajas: 1,
          unidades_por_caja: 15,
          precio_unitario: 1
        }
      ]
    });

    await expect(guiasService.entregar(created.data.id)).rejects.toThrow(
      "Solo se puede entregar una guia impresa"
    );

    statement("UPDATE guias SET estado = 'Impresa' WHERE id = ?").run(created.data.id);
    const delivered = await guiasService.entregar(created.data.id);

    expect(delivered).toEqual({ ok: true });
    const persistedGuide = statement("SELECT * FROM guias WHERE id = ?").get(created.data.id);
    expect(persistedGuide.estado).toBe("Entregada");
  });

  it("anula una guia no entregada y guarda el motivo", async () => {
    const created = await guiasService.crear({
      nro_guia: "G-004",
      origen_id: 1,
      destino_id: 2,
      fecha_emision: "2026-07-09",
      fecha_recojo: "2026-07-10",
      recepcionista: "Jose Ruiz",
      nro_bultos: 1,
      total_bultos: 1,
      peso_referencia: 4,
      items: [
        {
          descripcion: "Batas",
          categoria: "Proteccion",
          cantidad_cajas: 1,
          unidades_por_caja: 5,
          precio_unitario: 10
        }
      ]
    });

    const response = await guiasService.anular({
      id: created.data.id,
      motivo: "Error de registro"
    });

    expect(response).toEqual({ ok: true });
    const persistedGuide = statement("SELECT * FROM guias WHERE id = ?").get(created.data.id);
    expect(persistedGuide.estado).toBe("Anulada");
    expect(persistedGuide.motivo_anulacion).toBe("Error de registro");
  });
});
