import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ClipboardList, NotebookPen, Package2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";
import { Textarea } from "../components/ui/Textarea";

const defaultItem = {
  descripcion: "",
  codigo_producto: "",
  categoria: "",
  cantidad_cajas: 1,
  unidades_por_caja: 1,
  cantidad: 1,
  unidad: "UND",
  precio_unitario: 0
};

const emptyItemDraft = {
  descripcion: "",
  codigo_producto: "",
  categoria: "",
  cantidad_cajas: "",
  unidades_por_caja: "",
  cantidad: "",
  unidad: "UND",
  precio_unitario: ""
};

const emptyValues = {
  id: null,
  nro_guia: "",
  origen_id: "",
  destino_id: "",
  fecha_emision: new Date().toISOString().slice(0, 10),
  fecha_recojo: new Date().toISOString().slice(0, 10),
  recepcionista: "",
  nro_bultos: "",
  total_bultos: "",
  peso_referencia: "",
  observacion_operativa: "",
  items: []
};

function SectionCard({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_4px_8px_rgba(0,0,0,0.05)]">
      <div className="border-b border-slate-100 bg-[linear-gradient(180deg,rgba(248,250,252,0.96)_0%,rgba(255,255,255,1)_100%)] px-6 py-4">
        <div className="flex items-start gap-3">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 shadow-[0_4px_8px_rgba(59,130,246,0.12)]">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-[18px] font-semibold text-brand-900">{title}</h2>
            {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
          </div>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

const inputClassName =
  "h-11 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.025)] transition placeholder:text-slate-400 hover:border-blue-300 focus:border-[#66B2FF] focus:bg-white focus:shadow-[0_0_0_3px_rgba(102,178,255,0.18)]";

function RequiredLabel({ children }) {
  return (
    <span>
      {children} <span className="text-rose-500">*</span>
    </span>
  );
}

function toNumber(value, fallback = 0) {
  const normalized = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(normalized) ? normalized : fallback;
}

function getItemQuantity(item = {}) {
  if (item.cantidad_cajas === "" || item.unidades_por_caja === "") {
    return "";
  }

  const boxes = toNumber(item.cantidad_cajas);
  const unitsPerBox = toNumber(item.unidades_por_caja, 1);
  const calculated = boxes * unitsPerBox;
  return calculated > 0 ? calculated : toNumber(item.cantidad);
}

function getItemSubtotal(item = {}) {
  const quantity = getItemQuantity(item);
  if (quantity === "" || item.precio_unitario === "") {
    return "";
  }

  return quantity * toNumber(item.precio_unitario);
}

function hasItemContent(item = {}) {
  return Boolean(
    String(item.descripcion || "").trim() ||
      String(item.codigo_producto || "").trim() ||
      String(item.categoria || "").trim() ||
      toNumber(item.precio_unitario) > 0 ||
      toNumber(item.cantidad_cajas, 0) > 0
  );
}

function normalizeItem(item = {}) {
  return {
    ...defaultItem,
    ...item,
    cantidad_cajas: toNumber(item.cantidad_cajas, 1) || 1,
    unidades_por_caja: toNumber(item.unidades_por_caja, 1) || 1,
    cantidad: getItemQuantity({ ...defaultItem, ...item }),
    precio_unitario: toNumber(item.precio_unitario)
  };
}

export function NuevaGuiaPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const guiaId = searchParams.get("id");
  const [origenes, setOrigenes] = useState([]);
  const [destinos, setDestinos] = useState([]);
  const [serverMessage, setServerMessage] = useState("");
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [nextGuideNumber, setNextGuideNumber] = useState("");
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState(null);
  const [itemDraft, setItemDraft] = useState({ ...emptyItemDraft });
  const [itemError, setItemError] = useState("");
  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: emptyValues });
  const { fields, append, remove, replace, update } = useFieldArray({ control, name: "items" });
  const items = watch("items");

  useEffect(() => {
    window.api.origenes.listar({}).then((res) => setOrigenes(res.data));
    window.api.destinos.listar({}).then((res) => setDestinos(res.data));
  }, []);

  useEffect(() => {
    if (!guiaId) {
      reset(emptyValues);
      replace([]);
      window.api.guias.siguienteNumero().then((response) => {
        setNextGuideNumber(response.numero || "1");
      });
      return;
    }

    window.api.guias.obtener(Number(guiaId)).then((response) => {
      const guia = response.data;
      if (!guia) return;
      setNextGuideNumber(String(guia.numero_guia || guia.id || ""));
      reset({
        ...emptyValues,
        ...guia,
        observacion_operativa: guia.observacion_operativa || "",
        items: guia.items?.length ? guia.items : []
      });
      replace(guia.items?.length ? guia.items : []);
    });
  }, [guiaId, reset, replace]);

  const total = useMemo(
    () => (items || []).reduce((sum, item) => sum + getItemSubtotal(item), 0),
    [items]
  );

  function openItemModal(index = null) {
    setEditingItemIndex(index);
    setItemDraft(index === null ? { ...emptyItemDraft } : normalizeItem(items?.[index]));
    setItemError("");
    setItemModalOpen(true);
  }

  function closeItemModal() {
    setEditingItemIndex(null);
    setItemDraft({ ...emptyItemDraft });
    setItemError("");
    setItemModalOpen(false);
  }

  function changeItemDraft(name, value) {
    setItemDraft((prev) => {
      const next = { ...prev, [name]: value };
      return { ...next, cantidad: getItemQuantity(next) };
    });
  }

  function saveItemDraft() {
    if (!String(itemDraft.descripcion || "").trim()) {
      setItemError("Ingrese la descripcion del producto");
      return;
    }
    if (!String(itemDraft.categoria || "").trim()) {
      setItemError("Ingrese la categoria del producto");
      return;
    }

    const normalized = normalizeItem(itemDraft);
    if (editingItemIndex === null) {
      append(normalized);
    } else {
      update(editingItemIndex, normalized);
    }
    closeItemModal();
  }

  const onSubmit = handleSubmit(async (values) => {
    setSaving(true);
    setServerError("");
    setServerMessage("");

    try {
      const validItems = (values.items || []).filter((item) => String(item.descripcion || "").trim());
      if (!validItems.length) {
        throw new Error("Agregue al menos un producto a la guia");
      }

      const payload = {
        ...values,
        nro_bultos: toNumber(values.nro_bultos, 1),
        total_bultos: toNumber(values.total_bultos, 1),
        peso_referencia: toNumber(values.peso_referencia, 0),
        items: validItems.map((item) => ({
          ...item,
          cantidad: getItemQuantity(item)
        }))
      };

      if (guiaId) {
        await window.api.guias.actualizar({ ...payload, id: Number(guiaId) });
        setServerMessage("Guia actualizada correctamente");
      } else {
        await window.api.guias.crear(payload);
        setServerMessage("Guia guardada correctamente");
        reset(emptyValues);
        replace([]);
      }

      navigate("/listado");
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSaving(false);
    }
  });

  return (
    <div className="space-y-5">
      <form onSubmit={onSubmit} className="space-y-5">
        <SectionCard icon={ClipboardList} title="Datos generales">
          <div className="grid gap-x-6 gap-y-8 md:grid-cols-2 xl:grid-cols-5">
            <Field label={<RequiredLabel>Numero de guia</RequiredLabel>}>
              <div className="flex h-11 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.025)]">
                <span>{nextGuideNumber || "Generando..."}</span>
              </div>
            </Field>
            <Field label={<RequiredLabel>Codigo de guia</RequiredLabel>} error={errors.nro_guia?.message}>
              <Input className={inputClassName} {...register("nro_guia")} />
            </Field>
            <Field label={<RequiredLabel>Fecha de emision</RequiredLabel>}>
              <Input className={inputClassName} type="date" {...register("fecha_emision", { required: true })} />
            </Field>
            <Field label={<RequiredLabel>Fecha de recibo</RequiredLabel>}>
              <Input className={inputClassName} type="date" {...register("fecha_recojo", { required: true })} />
            </Field>
            <Field label="Recepcionista">
              <Input className={inputClassName} placeholder="" {...register("recepcionista")} />
            </Field>

            <Field label={<RequiredLabel>Origen</RequiredLabel>} error={errors.origen_id?.message}>
              <Select className={inputClassName} {...register("origen_id", { required: "Selecciona un origen" })}>
                <option value="">Seleccione origen</option>
                {origenes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={<RequiredLabel>Destino</RequiredLabel>} error={errors.destino_id?.message}>
              <Select className={inputClassName} {...register("destino_id", { required: "Selecciona un destino" })}>
                <option value="">Seleccione destino</option>
                {destinos.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={<RequiredLabel>Nro. bultos</RequiredLabel>} error={errors.nro_bultos?.message}>
              <Input
                className={inputClassName}
                type="number"
                min="1"
                {...register("nro_bultos", {
                  required: "Ingrese el numero de bultos",
                  min: { value: 1, message: "El numero de bultos debe ser mayor a 0" }
                })}
              />
            </Field>
            <Field label={<RequiredLabel>Total bultos</RequiredLabel>} error={errors.total_bultos?.message}>
              <Input
                className={inputClassName}
                type="number"
                min="1"
                {...register("total_bultos", {
                  required: "Ingrese el total de bultos",
                  min: { value: 1, message: "El total de bultos debe ser mayor a 0" }
                })}
              />
            </Field>
            <Field label={<RequiredLabel>Peso referencia (kg)</RequiredLabel>} error={errors.peso_referencia?.message}>
              <Input
                className={inputClassName}
                type="number"
                min="0"
                step="0.01"
                {...register("peso_referencia", {
                  required: "Ingrese el peso de referencia",
                  min: { value: 0, message: "El peso no puede ser negativo" }
                })}
              />
            </Field>
          </div>
        </SectionCard>

        <SectionCard icon={Package2} title="Items de la guia">
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_4px_10px_rgba(15,23,42,0.035)]">
              <div className="grid grid-cols-[minmax(220px,1.5fr)_140px_120px_92px] gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                <span>Descripcion</span>
                <span>Categoria</span>
                <span>Codigo</span>
                <span>Accion</span>
              </div>

              {fields.map((field, index) => {
                const item = items?.[index] || field;
                if (!hasItemContent(item)) return null;
                return (
                  <div
                    key={field.id}
                    className="grid min-h-[54px] grid-cols-[minmax(220px,1.5fr)_140px_120px_92px] items-center gap-3 border-b border-slate-100 px-4 py-2 text-sm last:border-b-0 hover:bg-blue-50/30"
                  >
                    <input type="hidden" {...register(`items.${index}.descripcion`)} />
                    <input type="hidden" {...register(`items.${index}.codigo_producto`)} />
                    <input type="hidden" {...register(`items.${index}.categoria`)} />
                    <input type="hidden" {...register(`items.${index}.cantidad_cajas`)} />
                    <input type="hidden" {...register(`items.${index}.unidades_por_caja`)} />
                    <input type="hidden" {...register(`items.${index}.cantidad`)} value={getItemQuantity(item).toFixed(2)} readOnly />
                    <input type="hidden" {...register(`items.${index}.unidad`)} />
                    <input type="hidden" {...register(`items.${index}.precio_unitario`)} />

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1F2A3C]">{item.descripcion || "Producto sin descripcion"}</p>
                    </div>
                    <span className="truncate text-slate-600">{item.categoria || "-"}</span>
                    <span className="truncate text-slate-600">{item.codigo_producto || "-"}</span>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        title="Editar producto"
                        className="inline-grid h-8 w-8 place-items-center rounded-lg border border-blue-200 bg-white text-blue-700 transition hover:border-[#66B2FF] hover:bg-blue-50 hover:shadow-[0_0_0_2px_rgba(102,178,255,0.14)]"
                        onClick={() => openItemModal(index)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Quitar producto"
                        className="inline-grid h-8 w-8 place-items-center rounded-lg border border-rose-200 bg-white text-rose-700 transition hover:bg-rose-50 hover:shadow-[0_0_0_2px_rgba(244,63,94,0.12)]"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {!fields.some((field, index) => hasItemContent(items?.[index] || field)) ? (
                <div className="px-4 py-8 text-center text-sm text-slate-500">
                  Aun no hay productos agregados a la guia.
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <Button
                type="button"
                className="h-10 rounded-lg bg-[#0066FF] px-4 py-0 text-sm font-semibold text-white shadow-[0_4px_8px_rgba(0,102,255,0.18)] hover:bg-[#0057d9] hover:shadow-[0_0_0_2px_#66B2FF]"
                onClick={() => openItemModal()}
              >
                <span className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Crear producto
                </span>
              </Button>
              <p className="text-base font-semibold text-brand-900">
                Valorizado total: <span className="text-blue-700">S/ {total.toFixed(2)}</span>
              </p>
            </div>

            {fields.length > 1 ? (
              <div className="flex justify-start">
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-4 py-0 text-xs font-semibold text-slate-600 shadow-none hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => replace([])}
                  >
                    <span className="flex items-center justify-center gap-2">
                      <Trash2 className="h-4 w-4" />
                      Limpiar productos
                    </span>
                  </Button>
              </div>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard icon={NotebookPen} title="Observacion">
          <Field label="Indicacion opcional">
            <Textarea
              className="min-h-[56px] rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition placeholder:text-slate-400 focus:border-[#66B2FF] focus:shadow-[0_0_0_1px_#66B2FF]"
              placeholder="Agregar una indicacion especial solo si es necesario"
              {...register("observacion_operativa")}
            />
          </Field>
        </SectionCard>

        {serverMessage ? <p className="text-sm font-medium text-emerald-700">{serverMessage}</p> : null}
        {serverError ? <p className="text-sm font-medium text-rose-700">{serverError}</p> : null}

        <div className="flex flex-wrap justify-end gap-3">
          <Button
            type="submit"
            disabled={saving}
            className="h-10 min-w-[140px] rounded-lg bg-[#0066FF] px-5 py-0 font-semibold text-white shadow-[0_4px_8px_rgba(0,102,255,0.18)] hover:bg-[#0057d9] hover:shadow-[0_0_0_2px_#66B2FF]"
          >
            {saving ? "Guardando..." : guiaId ? "Actualizar guia" : "Guardar guia"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-10 min-w-[140px] rounded-lg border border-slate-200 bg-[#E0E0E0] px-5 py-0 font-semibold text-slate-700 shadow-none hover:bg-slate-300"
            onClick={() => navigate("/listado")}
          >
            Cancelar
          </Button>
        </div>
      </form>

      <Modal open={itemModalOpen} title={editingItemIndex === null ? "Crear producto" : "Editar producto"} onClose={closeItemModal} width="max-w-2xl">
        <div className="mx-auto grid max-w-[640px] gap-x-4 gap-y-4 md:grid-cols-2">
          <Field label={<RequiredLabel>Descripcion</RequiredLabel>}>
            <Input
              className={`${inputClassName} max-w-[310px]`}
              value={itemDraft.descripcion}
              onChange={(event) => changeItemDraft("descripcion", event.target.value)}
            />
          </Field>
          <Field label="Codigo">
            <Input
              className={`${inputClassName} max-w-[310px]`}
              value={itemDraft.codigo_producto}
              onChange={(event) => changeItemDraft("codigo_producto", event.target.value)}
            />
          </Field>
          <Field label={<RequiredLabel>Categoria</RequiredLabel>}>
            <Input
              className={`${inputClassName} max-w-[310px]`}
              value={itemDraft.categoria}
              onChange={(event) => changeItemDraft("categoria", event.target.value)}
            />
          </Field>
        </div>
        {itemError ? <p className="mt-4 text-sm font-medium text-rose-700">{itemError}</p> : null}
        <div className="mx-auto mt-6 flex max-w-[640px] justify-end gap-3">
          <Button
            type="button"
            className="h-10 min-w-[130px] rounded-lg bg-[#0066FF] px-5 py-0 font-semibold text-white shadow-[0_4px_8px_rgba(0,102,255,0.18)] hover:bg-[#0057d9]"
            onClick={saveItemDraft}
          >
            Guardar
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-10 min-w-[130px] rounded-lg border border-slate-200 bg-slate-100 px-5 py-0 font-semibold text-slate-700 shadow-none hover:bg-slate-200"
            onClick={closeItemModal}
          >
            Cancelar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
