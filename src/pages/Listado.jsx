import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Eye,
  ListFilter,
  MoreHorizontal,
  Pencil,
  Printer,
  Search,
  Send,
  Trash2
} from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";
import { Textarea } from "../components/ui/Textarea";
import { useAuthStore } from "../store/authStore";

const filterInputClass =
  "h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition focus:border-[#66B2FF] focus:bg-white focus:shadow-[0_0_0_1px_#66B2FF]";

function FilterChip({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative min-w-[190px]">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full items-center gap-2 rounded-lg border bg-white px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition ${
          open
            ? "border-[#60A5FA] shadow-[0_0_0_1px_#60A5FA]"
            : "border-slate-200 hover:border-[#66B2FF]"
        }`}
      >
        <span className="shrink-0 text-xs font-semibold text-slate-500">{label}</span>
        <span className="min-w-0 flex-1 truncate text-left text-sm font-medium text-brand-900">{value || "Todos"}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition ${open ? "rotate-180 text-blue-600" : "text-slate-400"}`} />
      </button>

      {open ? (
        <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-[270px] max-w-[calc(100vw-3rem)] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-[0_18px_36px_rgba(15,23,42,0.14)]">
          <button
            type="button"
            onClick={() => {
              onChange({ target: { value: "" } });
              setOpen(false);
            }}
            className={`flex w-full items-center px-4 py-2 text-left text-sm transition ${
              !value ? "bg-[#2563EB] font-semibold text-white" : "text-slate-700 hover:bg-[#EAF2FF] hover:text-[#1E3A8A]"
            }`}
          >
            Todos
          </button>

          <div className="max-h-[430px] overflow-y-auto">
            {options.map((item) => {
              const active = item === value;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    onChange({ target: { value: item } });
                    setOpen(false);
                  }}
                  className={`flex w-full items-center px-4 py-2 text-left text-sm transition ${
                    active ? "bg-[#2563EB] font-semibold text-white" : "text-slate-700 hover:bg-[#EAF2FF] hover:text-[#1E3A8A]"
                  }`}
                >
                  <span className="truncate">{item}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ActionPill({ icon: Icon, children, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <Icon className="h-4 w-4" />
      {children}
    </button>
  );
}

export function ListadoPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("");
  const [origenFiltro, setOrigenFiltro] = useState("");
  const [destinoFiltro, setDestinoFiltro] = useState("");
  const [guias, setGuias] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [motivo, setMotivo] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadGuias(term = search, selectedEstado = estado) {
    const response = await window.api.guias.listar({ search: term, estado: selectedEstado });
    setGuias(response.data);

    if (selected) {
      const refreshed = response.data.find((item) => item.id === selected.id);
      setSelected(refreshed || null);
    }
  }

  useEffect(() => {
    loadGuias("", "");
  }, []);

  useEffect(() => {
    const refreshTimer = window.setInterval(() => {
      loadGuias();
    }, 5000);

    return () => window.clearInterval(refreshTimer);
  }, [search, estado, selected?.id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, estado, origenFiltro, destinoFiltro, rowsPerPage]);

  async function openDetail(id) {
    const response = await window.api.guias.obtener(id);
    setDetail(response.data);
  }

  async function handlePrint() {
    try {
      setError("");
      await window.api.guias.imprimir(selected.id);
      await loadGuias();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeliver() {
    try {
      setError("");
      await window.api.guias.entregar(selected.id);
      setConfirmAction(null);
      setActiveMenuId(null);
      await loadGuias();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancelGuide() {
    try {
      setError("");
      await window.api.guias.anular({ id: selected.id, motivo });
      setConfirmAction(null);
      setMotivo("");
      setActiveMenuId(null);
      await loadGuias();
    } catch (err) {
      setError(err.message);
    }
  }

  const isAdmin = user?.rol === "ADMIN";
  const canEdit = isAdmin && selected && !["Entregada", "Anulada"].includes(selected.estado);
  const canPrint = selected && selected.estado !== "Anulada";
  const canDeliver = selected && selected.estado === "Impresa";

  async function handleDeleteGuide() {
    if (!deleteTarget) return;

    try {
      setError("");
      await window.api.guias.eliminar(deleteTarget.id);
      setDeleteTarget(null);
      setActiveMenuId(null);
      if (selected?.id === deleteTarget.id) {
        setSelected(null);
      }
      await loadGuias();
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    }
  }

  async function clearQuickFilters() {
    setSearch("");
    setEstado("");
    setOrigenFiltro("");
    setDestinoFiltro("");
    setCurrentPage(1);
    setError("");
    await loadGuias("", "");
  }

  function exportCsv() {
    const rows = filteredGuias.map((guia) => [
      guia.numero_guia || "",
      guia.nro_guia || "-",
      guia.fecha_emision || "",
      guia.destino_nombre || "",
      `${guia.nro_bultos}/${guia.total_bultos}`,
      guia.recepcionista || "",
      guia.estado || ""
    ]);

    const csv = [
      ["Numero de guia", "Codigo de guia", "Fecha", "Destino", "Bultos", "Recepcionista", "Estado"],
      ...rows
    ]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "listado-guias.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const origenesUnicos = useMemo(
    () => [...new Set(guias.map((item) => item.origen_nombre).filter(Boolean))].sort(),
    [guias]
  );
  const destinosUnicos = useMemo(
    () => [...new Set(guias.map((item) => item.destino_nombre).filter(Boolean))].sort(),
    [guias]
  );
  const filteredGuias = useMemo(() => {
    return guias.filter((guia) => {
      if (origenFiltro && guia.origen_nombre !== origenFiltro) return false;
      if (destinoFiltro && guia.destino_nombre !== destinoFiltro) return false;
      return true;
    });
  }, [guias, origenFiltro, destinoFiltro]);

  useEffect(() => {
    if (selected && !filteredGuias.some((item) => item.id === selected.id)) {
      setSelected(null);
    }
  }, [filteredGuias, selected]);

  const totalPages = Math.max(1, Math.ceil(filteredGuias.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const paginatedGuias = filteredGuias.slice(startIndex, startIndex + rowsPerPage);

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_8px_rgba(0,0,0,0.05)]">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_140px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
            <Input
              className={`${filterInputClass} pl-10`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por guia, origen o destino..."
            />
          </div>

          <Select className={filterInputClass} value={estado} onChange={(event) => setEstado(event.target.value)}>
            <option value="">Todos los estados</option>
            <option value="Registrada">Registrada</option>
            <option value="Impresa">Impresa</option>
            <option value="Entregada">Entregada</option>
            <option value="Anulada">Anulada</option>
          </Select>

          <Button
            type="button"
            className="h-10 rounded-lg bg-[#0f4c81] px-4 py-0 font-semibold text-white shadow-[0_4px_8px_rgba(15,76,129,0.18)] hover:bg-[#0c3f6a] hover:shadow-[0_0_0_1px_#66B2FF]"
            onClick={() => loadGuias(search, estado)}
          >
            <span className="flex items-center justify-center gap-2">
              <Search className="h-4 w-4" />
              Buscar
            </span>
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <FilterChip label="Origen" value={origenFiltro} options={origenesUnicos} onChange={(event) => setOrigenFiltro(event.target.value)} />
            <FilterChip label="Destino" value={destinoFiltro} options={destinosUnicos} onChange={(event) => setDestinoFiltro(event.target.value)} />
          </div>

          <button type="button" onClick={clearQuickFilters} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-700">
            <ListFilter className="h-4 w-4" />
            Limpiar filtros
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_8px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[22px] font-semibold text-[#1F2A3C]">Guias registradas</h2>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-blue-600 transition hover:border-[#66B2FF] hover:bg-blue-50"
          >
            <Download className="h-4 w-4" />
            Exportar
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <ActionPill
            icon={Eye}
            disabled={!selected}
            onClick={() => selected && openDetail(selected.id)}
            className="bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            Detalle
          </ActionPill>
          <ActionPill
            icon={Printer}
            disabled={!canPrint}
            onClick={handlePrint}
            className="bg-[#0f4c81] text-white hover:bg-[#0c3f6a]"
          >
            Imprimir
          </ActionPill>
          <ActionPill
            icon={Send}
            disabled={!canDeliver}
            onClick={() => setConfirmAction("deliver")}
            className="bg-emerald-500 text-white hover:bg-emerald-600"
          >
            Entregar
          </ActionPill>
          {isAdmin ? (
            <ActionPill
              icon={Pencil}
              disabled={!canEdit}
              onClick={() => selected && navigate(`/nueva-guia?id=${selected.id}`)}
              className="bg-blue-100 text-blue-700 hover:bg-blue-200"
            >
              Editar
            </ActionPill>
          ) : null}
        </div>

        {error ? <p className="mt-4 text-sm font-medium text-rose-700">{error}</p> : null}

        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200/80">
          <div className="overflow-x-auto">
            <table className="min-w-[980px] table-fixed border-collapse bg-white text-sm xl:min-w-full">
              <colgroup>
                <col className="w-[12%]" />
                <col className="w-[12%]" />
                <col className="w-[11%]" />
                <col className="w-[23%]" />
                <col className="w-[9%]" />
                <col className="w-[20%]" />
                <col className="w-[9%]" />
                <col className="w-[8%]" />
              </colgroup>
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-2">Numero de guia</th>
                  <th className="px-4 py-2">Codigo de guia</th>
                  <th className="px-4 py-2">Fecha</th>
                  <th className="px-4 py-2">Destino</th>
                  <th className="px-4 py-2">Bultos</th>
                  <th className="px-4 py-2">Recepcionista</th>
                  <th className="px-4 py-2">Estado</th>
                  <th className="px-4 py-2 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedGuias.length ? (
                  paginatedGuias.map((guia) => {
                    const active = selected?.id === guia.id;
                    return (
                      <tr
                        key={guia.id}
                        className={`cursor-pointer border-t border-slate-100 transition ${active ? "bg-blue-50/80" : "hover:bg-slate-50"}`}
                        onClick={() => setSelected(guia)}
                      >
                        <td className="whitespace-nowrap px-4 py-2">
                          <span className="inline-flex min-w-[44px] items-center justify-center rounded-md bg-blue-50 px-2 py-0.5 text-sm font-semibold text-blue-700">
                            {guia.numero_guia}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 font-semibold text-brand-900">{guia.nro_guia || "-"}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-slate-600">{guia.fecha_emision}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-slate-700">
                          <span className="block truncate" title={guia.destino_nombre}>
                            {guia.destino_nombre}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-slate-600">
                          {guia.nro_bultos}/{guia.total_bultos}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-slate-700">
                          <span className="block truncate" title={guia.recepcionista || "-"}>
                            {guia.recepcionista || "-"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2">
                          <Badge>{guia.estado}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-center">
                          <div className="relative">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelected(guia);
                                setActiveMenuId((current) => (current === guia.id ? null : guia.id));
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-[#66B2FF] hover:text-blue-600"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>

                            {activeMenuId === guia.id ? (
                              <div className="absolute right-0 top-10 z-20 min-w-[200px] overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-[0_16px_34px_rgba(15,23,42,0.14)]">
                                {isAdmin && !["Entregada", "Anulada"].includes(guia.estado) ? (
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setSelected(guia);
                                      setActiveMenuId(null);
                                      setConfirmAction("cancel");
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Anular
                                  </button>
                                ) : null}
                                {isAdmin ? (
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setSelected(guia);
                                      setActiveMenuId(null);
                                      setDeleteTarget(guia);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Eliminar
                                  </button>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="8" className="px-4 py-10 text-center text-sm text-slate-500">
                      No hay guias registradas para los filtros aplicados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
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

      <Modal open={Boolean(detail)} title="Detalle de guia" onClose={() => setDetail(null)} width="max-w-2xl">
        {detail ? (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Numero de guia</p>
                <p className="mt-1 inline-flex rounded-lg bg-blue-50 px-3 py-1 font-semibold text-blue-700">{detail.numero_guia}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Codigo de guia</p>
                <p className="mt-1 font-medium text-slate-800">{detail.nro_guia || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Origen</p>
                <p className="mt-1 font-medium text-slate-800">{detail.origen_nombre}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Destino</p>
                <p className="mt-1 font-medium text-slate-800">{detail.destino_nombre}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Estado</p>
                <div className="mt-1">
                  <Badge>{detail.estado}</Badge>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full border-collapse text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="px-4 py-2">Descripcion</th>
                    <th className="px-4 py-2">Categoria</th>
                    <th className="px-4 py-2">Codigo</th>
                  </tr>
                </thead>
                <tbody>
                  {(detail.items || []).map((item) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="px-4 py-2">{item.descripcion}</td>
                      <td className="px-4 py-2">{item.categoria || "-"}</td>
                      <td className="px-4 py-2">{item.codigo_producto || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={confirmAction === "deliver"} title="Confirmar entrega" onClose={() => setConfirmAction(null)} width="max-w-xl">
        <div className="rounded-2xl border border-emerald-100 bg-[linear-gradient(135deg,#f8fffc_0%,#eefbf5_100%)] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_10px_26px_rgba(16,185,129,0.08)]">
          <p className="text-[15px] font-medium leading-7 text-slate-600">
            Guia <span className="font-semibold text-brand-900">{selected?.nro_guia || "-"}</span> al establecimiento{" "}
            <span className="font-semibold text-brand-900">{selected?.destino_nombre || "-"}</span>
          </p>
        </div>
        <div className="mt-6 flex gap-3">
          <Button type="button" variant="success" onClick={handleDeliver}>
            Confirmar
          </Button>
          <Button type="button" variant="secondary" onClick={() => setConfirmAction(null)}>
            Cancelar
          </Button>
        </div>
      </Modal>

      <Modal open={confirmAction === "cancel"} title="Anular guia" onClose={() => setConfirmAction(null)} width="max-w-xl">
        <p className="text-slate-600">Ingresa el motivo de anulacion. Este registro quedara trazado en auditoria.</p>
        <div className="mt-4">
          <Textarea value={motivo} onChange={(event) => setMotivo(event.target.value)} placeholder="Motivo de anulacion" />
        </div>
        <div className="mt-6 flex gap-3">
          <Button type="button" variant="danger" onClick={handleCancelGuide}>
            Confirmar anulacion
          </Button>
          <Button type="button" variant="secondary" onClick={() => setConfirmAction(null)}>
            Cancelar
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(deleteTarget)} title="Eliminar guia" onClose={() => setDeleteTarget(null)} width="max-w-lg">
        <div className="rounded-2xl border border-rose-100 bg-[linear-gradient(135deg,#fff8f8_0%,#fff1f2_100%)] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_26px_rgba(244,63,94,0.08)]">
          <p className="text-[15px] font-medium leading-7 text-slate-600">
            Se eliminara la guia <span className="font-semibold text-brand-900">{deleteTarget?.nro_guia || deleteTarget?.numero_guia || "-"}</span>.
          </p>
        </div>
        <div className="mt-6 flex gap-3">
          <Button type="button" variant="danger" onClick={handleDeleteGuide}>
            Eliminar
          </Button>
          <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancelar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
