import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  ChevronsLeft,
  ChevronsRight,
  Filter,
  Hospital,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Warehouse
} from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { formatPeruMobileForSave, isValidPeruMobile, normalizePeruMobile, PhoneInput } from "../components/ui/PhoneInput";
import { Select } from "../components/ui/Select";
import { useAuthStore } from "../store/authStore";

const emptyOrigin = {
  codigo: "",
  nombre: "",
  tipo: "almacen",
  distrito: "Chincha",
  responsable: "",
  telefono: "",
  activo: true
};

const fieldClass =
  "h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition focus:border-[#66B2FF] focus:bg-white focus:shadow-[0_0_0_1px_#66B2FF]";

function originIcon(tipo) {
  if (tipo === "hospital") return Hospital;
  if (tipo === "almacen") return Warehouse;
  return Building2;
}

function formatType(tipo) {
  const labels = {
    almacen: "Almacen",
    hospital: "Hospital",
    otro: "Otro"
  };
  return labels[tipo] || tipo;
}

export function OrigenesPage() {
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.rol === "ADMIN";
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyOrigin);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  async function loadItems() {
    const response = await window.api.origenes.listar({ incluirInactivos: true });
    setItems(response.data);
  }

  useEffect(() => {
    loadItems();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchTerm]);

  function openForm(item = null) {
    setEditing(item);
    setForm(item ? { ...item, telefono: normalizePeruMobile(item.telefono), activo: Boolean(item.activo) } : emptyOrigin);
    setError("");
    setOpen(true);
  }

  function closeForm() {
    setEditing(null);
    setForm(emptyOrigin);
    setError("");
    setOpen(false);
  }

  async function submitForm() {
    try {
      if (!isValidPeruMobile(form.telefono)) {
        setError("El telefono debe tener 9 digitos");
        return;
      }

      const payload = { ...form, telefono: formatPeruMobileForSave(form.telefono) };

      if (editing) {
        await window.api.origenes.actualizar({ ...payload, id: editing.id, activo: form.activo });
      } else {
        await window.api.origenes.crear(payload);
      }
      closeForm();
      await loadItems();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleItem(item) {
    setActiveMenuId(null);
    await window.api.origenes.toggle(item.id);
    await loadItems();
  }

  async function deleteItem(item) {
    try {
      setDeleteError("");
      await window.api.origenes.eliminar(item.id);
      setDeleteTarget(null);
      setActiveMenuId(null);
      await loadItems();
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  const filteredItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (!term) return true;
      return [item.nombre, item.codigo, item.tipo, item.distrito].some((value) => String(value || "").toLowerCase().includes(term));
    });

    return [...filtered].sort((a, b) => Number(b.id) - Number(a.id));
  }, [items, searchTerm]);

  const rowsPerPage = 4;
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const visibleItems = filteredItems.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_8px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {isAdmin ? (
            <Button
              type="button"
              className="h-10 min-w-[140px] rounded-lg bg-[#0066FF] px-5 py-0 font-semibold text-white shadow-[0_4px_8px_rgba(0,102,255,0.18)] hover:bg-[#0057d9] hover:shadow-[0_0_0_2px_#66B2FF]"
              onClick={() => openForm()}
            >
              <span className="flex items-center justify-center gap-2">
                <Plus className="h-4 w-4" />
                Nuevo origen
              </span>
            </Button>
          ) : null}

          <div className="flex flex-1 flex-wrap justify-end gap-3">
            <div className="relative w-full max-w-[430px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
              <Input
                className={`${fieldClass} pl-10`}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar origen por nombre o codigo..."
              />
            </div>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#66B2FF] hover:text-blue-600"
            >
              <Filter className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200/80 bg-white shadow-[0_4px_8px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div>
            <div className="flex items-center gap-3">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-[18px] font-semibold text-[#1F2A3C]">Lista de origenes</h2>
              </div>
            </div>
          </div>

        </div>

        <div className="space-y-2 p-6">
          {visibleItems.length ? (
            visibleItems.map((item) => {
              const Icon = originIcon(item.tipo);
              return (
                <div
                  key={item.id}
                  className="grid min-h-[40px] items-center gap-2 rounded-lg border border-slate-100 bg-white px-3 py-1 shadow-[0_3px_8px_rgba(15,23,42,0.025)] transition hover:border-blue-100 hover:shadow-[0_8px_18px_rgba(37,99,235,0.07)] lg:grid-cols-[34px_minmax(0,1fr)_auto]"
                >
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <p className="min-w-[190px] truncate text-sm font-semibold leading-none text-[#1F2A3C]">{item.nombre}</p>
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">{item.codigo}</span>
                      <span className="text-sm text-slate-600">{formatType(item.tipo)}</span>
                      <span className="flex items-center gap-1 text-sm text-slate-500">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {item.distrito || "Sin distrito"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-start gap-2 lg:justify-end">
                    <Badge>{item.activo ? "Activo" : "Inactivo"}</Badge>
                    {isAdmin ? (
                      <>
                        <button
                          type="button"
                          className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-sm font-semibold text-blue-700 transition hover:border-[#66B2FF] hover:bg-blue-50"
                          onClick={() => openForm(item)}
                        >
                          <Pencil className="h-4 w-4" />
                          Editar
                        </button>
                        <div className="relative">
                          <button
                            type="button"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#66B2FF] hover:text-blue-600"
                            onClick={() => setActiveMenuId((current) => (current === item.id ? null : item.id))}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {activeMenuId === item.id ? (
                            <div className="absolute right-0 top-10 z-20 min-w-[190px] overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_16px_34px_rgba(15,23,42,0.14)]">
                              <button
                                type="button"
                                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                                  item.activo
                                    ? "text-rose-700 hover:bg-rose-50"
                                    : "text-emerald-700 hover:bg-emerald-50"
                                }`}
                                onClick={() => toggleItem(item)}
                              >
                                <Trash2 className="h-4 w-4" />
                                {item.activo ? "Desactivar" : "Activar"}
                              </button>
                              <button
                                type="button"
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
                                onClick={() => {
                                  setDeleteError("");
                                  setDeleteTarget(item);
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                                Eliminar
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
              No se encontraron origenes con los filtros aplicados.
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-6 py-5">
          <div />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setPage(Math.max(1, safePage - 1))}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-[#66B2FF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0066FF] text-sm font-semibold text-white shadow-[0_4px_8px_rgba(0,102,255,0.18)]"
            >
              {safePage}
            </button>
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setPage(Math.min(totalPages, safePage + 1))}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-[#66B2FF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <Modal open={open} title={editing ? "Editar origen" : "Nuevo origen"} onClose={closeForm} width="max-w-2xl">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Codigo">
            <Input className={fieldClass} value={form.codigo} onChange={(event) => setForm((prev) => ({ ...prev, codigo: event.target.value }))} />
          </Field>
          <Field label="Nombre">
            <Input className={fieldClass} value={form.nombre} onChange={(event) => setForm((prev) => ({ ...prev, nombre: event.target.value }))} />
          </Field>
          <Field label="Tipo">
            <Select className={fieldClass} value={form.tipo} onChange={(event) => setForm((prev) => ({ ...prev, tipo: event.target.value }))}>
              <option value="almacen">Almacen</option>
              <option value="hospital">Hospital</option>
              <option value="otro">Otro</option>
            </Select>
          </Field>
          <Field label="Distrito">
            <Input className={fieldClass} value={form.distrito} onChange={(event) => setForm((prev) => ({ ...prev, distrito: event.target.value }))} />
          </Field>
          <Field label="Responsable">
            <Input className={fieldClass} value={form.responsable} onChange={(event) => setForm((prev) => ({ ...prev, responsable: event.target.value }))} />
          </Field>
          <Field label="Telefono">
            <PhoneInput className="h-10 rounded-lg" value={form.telefono} onValueChange={(value) => setForm((prev) => ({ ...prev, telefono: value }))} />
          </Field>
        </div>
        {error ? <p className="mt-4 text-sm font-medium text-rose-700">{error}</p> : null}
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" className="h-10 min-w-[120px] rounded-lg bg-[#0066FF] px-5 py-0 font-semibold text-white hover:bg-[#0057d9]" onClick={submitForm}>
            Guardar
          </Button>
          <Button type="button" variant="secondary" className="h-10 min-w-[120px] rounded-lg bg-slate-200 px-5 py-0 font-semibold text-slate-700 hover:bg-slate-300" onClick={closeForm}>
            Cancelar
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Eliminar origen"
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError("");
        }}
        width="max-w-lg"
      >
        <div className="rounded-2xl border border-rose-100 bg-[linear-gradient(135deg,#fff8f8_0%,#fff1f2_100%)] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_26px_rgba(244,63,94,0.08)]">
          <p className="text-[15px] font-medium leading-7 text-slate-600">
            Se eliminara el origen <span className="font-semibold text-brand-900">{deleteTarget?.nombre || "-"}</span>.
          </p>
        </div>
        {deleteError ? <p className="mt-4 text-sm font-medium text-rose-700">{deleteError}</p> : null}
        <div className="mt-6 flex gap-3">
          <Button type="button" variant="danger" onClick={() => deleteTarget && deleteItem(deleteTarget)}>
            Eliminar
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setDeleteTarget(null);
              setDeleteError("");
            }}
          >
            Cancelar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
