import { describe, expect, it, vi } from "vitest";

const {
  buildValorizado,
  ensureDeletable,
  ensureEditable,
  ensureNonNegativeNumber,
  ensureValidDate,
  getCalculatedQuantity,
  normalizeGuidePayload,
  normalizeItems,
  toPositiveInteger
} = require("./guia-validation");

function createReferenceResolver() {
  return vi.fn((tableName, id, fieldName) => {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw new Error(`${fieldName} no existe o esta inactivo.`);
    }
    return numericId;
  });
}

describe("guia-validation", () => {
  it("valida fechas con formato esperado", () => {
    expect(ensureValidDate("2026-07-09", "La fecha de emision")).toBe("2026-07-09");
    expect(() => ensureValidDate("09/07/2026", "La fecha de emision")).toThrow(
      "La fecha de emision no es valida."
    );
  });

  it("rechaza enteros no positivos", () => {
    expect(() => toPositiveInteger(0, "La guia")).toThrow("La guia no es valido.");
    expect(toPositiveInteger("7", "La guia")).toBe(7);
  });

  it("normaliza numeros decimales y respeta limites", () => {
    expect(ensureNonNegativeNumber("12,5", "El peso")).toBe(12.5);
    expect(() =>
      ensureNonNegativeNumber(-1, "El peso")
    ).toThrow("El peso no es valido.");
    expect(() =>
      ensureNonNegativeNumber(1000001, "El peso", { max: 1000000 })
    ).toThrow("El peso supera el maximo permitido.");
  });

  it("calcula la cantidad total y el valorizado de los items", () => {
    const items = [
      { cantidad_cajas: 3, unidades_por_caja: 10, precio_unitario: 2.5 },
      { cantidad_cajas: 2, unidades_por_caja: 4, precio_unitario: 1.25 }
    ];

    expect(getCalculatedQuantity(items[0])).toBe(30);
    expect(buildValorizado(items)).toBe(85);
  });

  it("normaliza items validos y asigna orden secuencial", () => {
    const items = normalizeItems([
      {
        descripcion: " Guantes quirurgicos ",
        codigo_producto: " GQ-01 ",
        categoria: " Insumos ",
        cantidad_cajas: "2",
        unidades_por_caja: "25",
        unidad: "",
        precio_unitario: "4.5"
      }
    ]);

    expect(items).toEqual([
      {
        descripcion: "Guantes quirurgicos",
        codigo_producto: "GQ-01",
        categoria: "Insumos",
        cantidad_cajas: 2,
        unidades_por_caja: 25,
        cantidad: 50,
        unidad: "UND",
        precio_unitario: 4.5,
        orden: 1
      }
    ]);
  });

  it("rechaza items sin categoria o con cantidades invalidas", () => {
    expect(() =>
      normalizeItems([
        {
          descripcion: "Alcohol",
          categoria: "",
          cantidad_cajas: 1,
          unidades_por_caja: 10,
          precio_unitario: 2
        }
      ])
    ).toThrow("La categoria del producto es obligatoria.");

    expect(() =>
      normalizeItems([
        {
          descripcion: "Alcohol",
          categoria: "Limpieza",
          cantidad_cajas: 0,
          unidades_por_caja: 10,
          precio_unitario: 2
        }
      ])
    ).toThrow("La cantidad de cajas no es valido.");
  });

  it("normaliza una guia completa usando resolvedor de referencias", () => {
    const ensureExistingReference = createReferenceResolver();
    const payload = normalizeGuidePayload(
      {
        id: 12,
        nro_guia: " G-2026-001 ",
        origen_id: 1,
        destino_id: 2,
        fecha_emision: "2026-07-09",
        fecha_recojo: "2026-07-10",
        recepcionista: " Ana Perez ",
        nro_bultos: "5",
        total_bultos: "5",
        peso_referencia: "25,5",
        items: [
          {
            descripcion: "Gasas",
            categoria: "Curacion",
            cantidad_cajas: 1,
            unidades_por_caja: 30,
            precio_unitario: 3
          }
        ]
      },
      { requireId: true, ensureExistingReference }
    );

    expect(ensureExistingReference).toHaveBeenNthCalledWith(1, "origenes", 1, "El origen");
    expect(ensureExistingReference).toHaveBeenNthCalledWith(2, "establecimientos", 2, "El destino");
    expect(payload).toMatchObject({
      id: 12,
      nro_guia: "G-2026-001",
      origen_id: 1,
      destino_id: 2,
      fecha_emision: "2026-07-09",
      fecha_recojo: "2026-07-10",
      recepcionista: "Ana Perez",
      nro_bultos: 5,
      total_bultos: 5,
      peso_referencia: 25.5
    });
    expect(payload.items).toHaveLength(1);
  });

  it("rechaza guias sin items o con fechas invertidas", () => {
    const ensureExistingReference = createReferenceResolver();

    expect(() =>
      normalizeGuidePayload(
        {
          origen_id: 1,
          destino_id: 2,
          fecha_emision: "2026-07-10",
          fecha_recojo: "2026-07-09",
          nro_bultos: 1,
          total_bultos: 1,
          peso_referencia: 0,
          items: [
            {
              descripcion: "Gasas",
              categoria: "Curacion",
              cantidad_cajas: 1,
              unidades_por_caja: 10,
              precio_unitario: 2
            }
          ]
        },
        { ensureExistingReference }
      )
    ).toThrow("La fecha de recojo no puede ser menor a la fecha de emision");

    expect(() =>
      normalizeGuidePayload(
        {
          origen_id: 1,
          destino_id: 2,
          fecha_emision: "2026-07-09",
          fecha_recojo: "2026-07-10",
          nro_bultos: 1,
          total_bultos: 1,
          peso_referencia: 0,
          items: []
        },
        { ensureExistingReference }
      )
    ).toThrow("Agregue al menos un producto a la guia");
  });

  it("protege guias entregadas frente a edicion o eliminacion", () => {
    expect(() => ensureEditable(null)).toThrow("Guia no encontrada");
    expect(() => ensureEditable({ estado: "Entregada" })).toThrow(
      "Una guia entregada no puede modificarse"
    );
    expect(() => ensureDeletable({ estado: "Entregada" })).toThrow(
      "Una guia entregada no puede eliminarse"
    );
    expect(() => ensureDeletable({ estado: "Impresa" })).not.toThrow();
  });
});
