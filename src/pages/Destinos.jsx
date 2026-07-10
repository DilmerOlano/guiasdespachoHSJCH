import { useEffect, useMemo, useState } from "react";
import { Building2, ChevronsLeft, ChevronsRight, Filter, Hospital, MapPin, MoreHorizontal, Pencil, Search, Trash2, Warehouse } from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { formatPeruMobileForSave, isValidPeruMobile, normalizePeruMobile, PhoneInput } from "../components/ui/PhoneInput";
import { Select } from "../components/ui/Select";
import { useAuthStore } from "../store/authStore";

const emptyDestination = {
  codigo: "",
  nombre: "",
  tipo: "centro_salud",
  distrito: "Chincha",
  responsable: "",
  telefono: "",
  activo: true
};

function destinationIcon(tipo) {
  if (tipo === "hospital") return Hospital;
  if (tipo === "almacen") return Warehouse;
  return Building2;
}

function formatType(tipo) {
  const labels = {
    centro_salud: "Centro de salud",
    puesto_salud: "Puesto de salud",
    hospital: "Hospital",
    almacen: "Almacen",
    otro: "Otro"
  };
  return labels[tipo] || tipo;
}

export function DestinosPage() {
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.rol === "ADMIN";
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyDestination);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  async function loadItems() {
    const response = await window.api.destinos.listar({ incluirInactivos: true });
    setItems(response.data);
  }

  useEffect(() => {
    loadItems();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [rowsPerPage, searchTerm]);

  function closeForm() {
    setEditing(null);
    setForm({ ...emptyDestination });
    setError("");
    setOpen(false);
  }

  function openForm(item = null) {
    setEditing(item);
    setForm(item ? { ...item, telefono: normalizePeruMobile(item.telefono), activo: Boolean(item.activo) } : { ...emptyDestination });
    setError("");
    setOpen(true);
  }

  async function submitForm() {
    try {
      if (!isValidPeruMobile(form.telefono)) {
        setError("El telefono debe tener 9 digitos");
        return;
      }

      const payload = { ...form, telefono: formatPeruMobileForSave(form.telefono) };

      if (editing) {
        await window.api.destinos.actualizar({ ...payload, id: editing.id, activo: form.activo });
      } else {
        await window.api.destinos.crear(payload);
      }
      closeForm();
      await loadItems();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleItem(item) {
    setActiveMenuId(null);
    await window.api.destinos.toggle(item.id);
    await loadItems();
  }

  async function deleteItem(item) {
    try {
      setDeleteError("");
      await window.api.destinos.eliminar(item.id);
      setDeleteTarget(null);
      setActiveMenuId(null);
      await loadItems();
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  const filteredItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return items;

    return items.filter((item) =>
      [item.nombre, item.codigo, item.tipo, item.distrito].some((value) => String(value || "").toLowerCase().includes(term))
    );
  }, [items, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const visibleItems = filteredItems.slice(startIndex, startIndex + rowsPerPage);

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] bg-white p-6 shadow-panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          {isAdmin ? <Button type="button" onClick={() => openForm()}>Nuevo establecimiento</Button> : <div />}

          <div className="flex flex-1 flex-wrap justify-end gap-3">
            <div className="relative w-full max-w-[430px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
              <Input
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 pl-10 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition focus:border-[#66B2FF] focus:bg-white focus:shadow-[0_0_0_1px_#66B2FF]"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar destino por nombre o codigo..."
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

        <div className="grid gap-2">
          {visibleItems.length ? (
            visibleItems.map((item) => {
            const Icon = destinationIcon(item.tipo);

            return (
              <div
                key={item.id}
                className="grid min-h-[40px] items-center gap-2 rounded-lg border border-slate-100 bg-white px-3 py-1 shadow-[0_3px_8px_rgba(15,23,42,0.025)] transition hover:border-blue-100 hover:shadow-[0_8px_18px_rgba(37,99,235,0.07)] lg:grid-cols-[34px_minmax(0,1fr)_auto]"
              >
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
                  <Icon className="h-4 w-4" />
                </div>

                <div className="min-w-0">
                  <div className="grid items-center gap-x-6 gap-y-1 lg:grid-cols-[minmax(240px,0.82fr)_minmax(360px,1.18fr)]">
                    <p className="min-w-0 truncate text-sm font-semibold leading-none text-[#1F2A3C]" title={item.nombre}>
                      {item.nombre}
                    </p>
                    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 lg:pl-4">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">{item.codigo}</span>
                      <span className="text-sm text-slate-600">{formatType(item.tipo)}</span>
                      <span className="flex items-center gap-1 text-sm text-slate-500">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {item.distrito || "Sin distrito"}
                      </span>
                    </div>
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
              No se encontraron destinos para la busqueda realizada.
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-[0_8px_20px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              className="h-10 w-[150px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-none transition hover:border-blue-200 focus:border-[#66B2FF] focus:shadow-[0_0_0_1px_#66B2FF]"
              value={String(rowsPerPage)}
              onChange={(event) => setRowsPerPage(Number(event.target.value))}
            >
              <option value="10">10 por pagina</option>
              <option value="20">20 por pagina</option>
              <option value="50">50 por pagina</option>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
              className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button type="button" className="grid h-9 w-9 place-items-center rounded-lg bg-[#0066FF] text-sm font-semibold text-white shadow-[0_8px_18px_rgba(0,102,255,0.22)]">
              {safePage}
            </button>
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
              className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <Modal open={open} title={editing ? "Editar destino" : "Nuevo destino"} onClose={closeForm} width="max-w-2xl">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Codigo">
            <Input value={form.codigo} onChange={(event) => setForm((prev) => ({ ...prev, codigo: event.target.value }))} />
          </Field>
          <Field label="Nombre">
            <Input value={form.nombre} onChange={(event) => setForm((prev) => ({ ...prev, nombre: event.target.value }))} />
          </Field>
          <Field label="Tipo">
            <Select value={form.tipo} onChange={(event) => setForm((prev) => ({ ...prev, tipo: event.target.value }))}>
              <option value="centro_salud">Centro de salud</option>
              <option value="puesto_salud">Puesto de salud</option>
              <option value="hospital">Hospital</option>
              <option value="almacen">Almacen</option>
              <option value="otro">Otro</option>
            </Select>
          </Field>
          <Field label="Distrito">
            <Input value={form.distrito} onChange={(event) => setForm((prev) => ({ ...prev, distrito: event.target.value }))} />
          </Field>
          <Field label="Responsable">
            <Input value={form.responsable} onChange={(event) => setForm((prev) => ({ ...prev, responsable: event.target.value }))} />
          </Field>
          <Field label="Telefono">
            <PhoneInput value={form.telefono} onValueChange={(value) => setForm((prev) => ({ ...prev, telefono: value }))} />
          </Field>
        </div>
        {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}
        <div className="mt-6 flex gap-3">
          <Button type="button" onClick={submitForm}>
            Guardar
          </Button>
          <Button type="button" variant="secondary" onClick={closeForm}>
            Cancelar
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Eliminar destino"
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError("");
        }}
        width="max-w-lg"
      >
        <div className="rounded-2xl border border-rose-100 bg-[linear-gradient(135deg,#fff8f8_0%,#fff1f2_100%)] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_26px_rgba(244,63,94,0.08)]">
          <p className="text-[15px] font-medium leading-7 text-slate-600">
            Se eliminara el destino <span className="font-semibold text-brand-900">{deleteTarget?.nombre || "-"}</span>.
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
