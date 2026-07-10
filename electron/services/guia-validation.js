function toNumber(value, fallback = 0) {
  const normalized = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(normalized) ? normalized : fallback;
}

function toPositiveInteger(value, fieldName) {
  const normalized = Number(value);
  if (!Number.isInteger(normalized) || normalized <= 0) {
    throw new Error(`${fieldName} no es valido.`);
  }
  return normalized;
}

function ensureStringLength(value, maxLength, fieldName) {
  const normalized = String(value || "").trim();
  if (normalized.length > maxLength) {
    throw new Error(`${fieldName} supera el maximo permitido.`);
  }
  return normalized;
}

function ensureValidDate(value, fieldName) {
  const normalized = String(value || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    throw new Error(`${fieldName} no es valida.`);
  }

  const parsed = new Date(`${normalized}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${fieldName} no es valida.`);
  }

  return normalized;
}

function ensureNonNegativeNumber(value, fieldName, { allowZero = true, max = null } = {}) {
  const normalized = toNumber(value, NaN);
  const isInvalid = Number.isNaN(normalized) || normalized < 0 || (!allowZero && normalized === 0);
  if (isInvalid) {
    throw new Error(`${fieldName} no es valido.`);
  }
  if (max !== null && normalized > max) {
    throw new Error(`${fieldName} supera el maximo permitido.`);
  }
  return normalized;
}

function getCalculatedQuantity(item = {}) {
  const cantidadCajas = toNumber(item.cantidad_cajas);
  const unidadesPorCaja = toNumber(item.unidades_por_caja, 1);
  const cantidadTotal = cantidadCajas * unidadesPorCaja;
  return cantidadTotal > 0 ? cantidadTotal : toNumber(item.cantidad);
}

function buildValorizado(items = []) {
  return items.reduce((total, item) => {
    const cantidad = getCalculatedQuantity(item);
    const precio = toNumber(item.precio_unitario);
    return total + cantidad * precio;
  }, 0);
}

function normalizeItems(items = []) {
  return items
    .filter((item) => String(item.descripcion || "").trim())
    .map((item, index) => {
      const descripcion = ensureStringLength(item.descripcion, 180, "La descripcion del producto");
      if (!descripcion) {
        throw new Error("La descripcion del producto es obligatoria.");
      }

      const codigoProducto = ensureStringLength(item.codigo_producto, 60, "El codigo del producto") || null;
      const categoria = ensureStringLength(item.categoria, 120, "La categoria del producto");
      if (!categoria) {
        throw new Error("La categoria del producto es obligatoria.");
      }

      const cantidadCajas = ensureNonNegativeNumber(item.cantidad_cajas, "La cantidad de cajas", {
        allowZero: false,
        max: 100000
      });
      const unidadesPorCaja = ensureNonNegativeNumber(item.unidades_por_caja, "Las unidades por caja", {
        allowZero: false,
        max: 100000
      });
      const cantidad = getCalculatedQuantity(item);
      const normalizedQuantity = ensureNonNegativeNumber(cantidad, "La cantidad total", {
        allowZero: false,
        max: 1000000
      });
      const unidad = ensureStringLength(item.unidad || "UND", 20, "La unidad") || "UND";
      const precioUnitario = ensureNonNegativeNumber(item.precio_unitario, "El precio unitario", {
        max: 1000000
      });

      return {
        descripcion,
        codigo_producto: codigoProducto,
        categoria,
        cantidad_cajas: cantidadCajas,
        unidades_por_caja: unidadesPorCaja,
        cantidad: normalizedQuantity,
        unidad,
        precio_unitario: precioUnitario,
        orden: index + 1
      };
    });
}

function normalizeGuidePayload(payload = {}, { requireId = false, ensureExistingReference } = {}) {
  if (typeof ensureExistingReference !== "function") {
    throw new Error("ensureExistingReference es obligatorio para normalizar la guia.");
  }

  const normalized = {
    id: requireId ? toPositiveInteger(payload.id, "La guia") : null,
    nro_guia: ensureStringLength(payload.nro_guia, 40, "El codigo de guia") || null,
    origen_id: ensureExistingReference("origenes", payload.origen_id, "El origen"),
    destino_id: ensureExistingReference("establecimientos", payload.destino_id, "El destino"),
    fecha_emision: ensureValidDate(payload.fecha_emision, "La fecha de emision"),
    fecha_recojo: ensureValidDate(payload.fecha_recojo, "La fecha de recojo"),
    recepcionista: ensureStringLength(payload.recepcionista, 140, "El recepcionista") || null,
    nro_bultos: ensureNonNegativeNumber(payload.nro_bultos, "El numero de bultos", {
      allowZero: false,
      max: 100000
    }),
    total_bultos: ensureNonNegativeNumber(payload.total_bultos, "El total de bultos", {
      allowZero: false,
      max: 100000
    }),
    peso_referencia: ensureNonNegativeNumber(payload.peso_referencia, "El peso de referencia", {
      max: 1000000
    }),
    items: normalizeItems(payload.items || [])
  };

  if (normalized.fecha_recojo < normalized.fecha_emision) {
    throw new Error("La fecha de recojo no puede ser menor a la fecha de emision");
  }

  if (!normalized.items.length) {
    throw new Error("Agregue al menos un producto a la guia");
  }

  return normalized;
}

function ensureEditable(guia) {
  if (!guia) throw new Error("Guia no encontrada");
  if (guia.estado === "Entregada") throw new Error("Una guia entregada no puede modificarse");
}

function ensureDeletable(guia) {
  if (!guia) throw new Error("Guia no encontrada");
  if (guia.estado === "Entregada") {
    throw new Error("Una guia entregada no puede eliminarse");
  }
}

module.exports = {
  buildValorizado,
  ensureDeletable,
  ensureEditable,
  ensureNonNegativeNumber,
  ensureStringLength,
  ensureValidDate,
  getCalculatedQuantity,
  normalizeGuidePayload,
  normalizeItems,
  toNumber,
  toPositiveInteger
};
