import { useEffect, useState } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";

const actionOptions = ["", "LOGIN", "LOGIN_FAILED", "LOGIN_BLOCKED", "LOGOUT", "ACCESS_DENIED", "SESSION_EXPIRED", "CREATE", "UPDATE", "PRINT", "DELIVER", "CANCEL", "TOGGLE", "DELETE", "EXPORT_EXCEL", "EXPORT_PDF"];
const levelOptions = ["", "INFO", "WARNING", "CRITICAL"];
const moduleOptions = ["", "seguridad", "usuarios", "catalogos", "guias", "reportes", "mantenimiento"];

const actionLabels = {
  "": "Todas las acciones",
  LOGIN: "Inicio de sesion",
  LOGIN_FAILED: "Inicio de sesion fallido",
  LOGIN_BLOCKED: "Bloqueo temporal de acceso",
  LOGOUT: "Cierre de sesion",
  ACCESS_DENIED: "Acceso denegado",
  SESSION_EXPIRED: "Sesion vencida",
  CREATE: "Creacion de registro",
  UPDATE: "Actualizacion de registro",
  PRINT: "Impresion",
  DELIVER: "Entrega",
  CANCEL: "Anulacion",
  TOGGLE: "Activar / desactivar",
  DELETE: "Eliminacion de registro",
  EXPORT_EXCEL: "Exportar Excel",
  EXPORT_PDF: "Exportar PDF"
};

const levelLabels = {
  "": "Todos los niveles",
  INFO: "Actividad normal",
  WARNING: "Alerta",
  CRITICAL: "Critico"
};

const moduleLabels = {
  "": "Todos los modulos",
  seguridad: "Seguridad",
  usuarios: "Usuarios",
  catalogos: "Origenes y destinos",
  guias: "Guias",
  reportes: "Reportes",
  mantenimiento: "Mantenimiento"
};

function parseDetail(detail) {
  if (!detail) return null;
  try {
    return JSON.parse(detail);
  } catch {
    return null;
  }
}

function badgeClass(level) {
  if (level === "CRITICAL") return "bg-rose-50 text-rose-700";
  if (level === "WARNING") return "bg-amber-50 text-amber-700";
  return "bg-emerald-50 text-emerald-700";
}

function getActionLabel(action) {
  return actionLabels[action] || action || "-";
}

function getLevelLabel(level) {
  return levelLabels[level] || level || "-";
}

function getModuleLabel(module) {
  return moduleLabels[module] || module || "-";
}

export function AuditoriaPage() {
  const [search, setSearch] = useState("");
  const [accion, setAccion] = useState("");
  const [nivel, setNivel] = useState("");
  const [modulo, setModulo] = useState("");
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  async function loadRows(nextSearch = search, nextAction = accion, nextLevel = nivel, nextModule = modulo) {
    const response = await window.api.auditoria.listar({
      search: nextSearch,
      accion: nextAction,
      nivel: nextLevel,
      modulo: nextModule
    });
    setRows(response.data);
    setCurrentPage(1);
  }

  useEffect(() => {
    loadRows("", "");
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const visibleRows = rows.slice(startIndex, startIndex + rowsPerPage);

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_220px_180px_180px_auto]">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por accion, tabla o usuario" />
          <Select value={accion} onChange={(event) => setAccion(event.target.value)}>
            {actionOptions.map((option) => (
              <option key={option || "all"} value={option}>
                {getActionLabel(option)}
              </option>
            ))}
          </Select>
          <Select value={nivel} onChange={(event) => setNivel(event.target.value)}>
            {levelOptions.map((option) => (
              <option key={option || "all-levels"} value={option}>
                {getLevelLabel(option)}
              </option>
            ))}
          </Select>
          <Select value={modulo} onChange={(event) => setModulo(event.target.value)}>
            {moduleOptions.map((option) => (
              <option key={option || "all-modules"} value={option}>
                {getModuleLabel(option)}
              </option>
            ))}
          </Select>
          <Button type="button" onClick={() => loadRows(search, accion, nivel, modulo)}>
            Buscar
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
          <p><span className="font-semibold text-slate-700">Accion:</span> que paso en el sistema.</p>
          <p><span className="font-semibold text-slate-700">Nivel:</span> que tan importante o sensible fue el evento.</p>
          <p><span className="font-semibold text-slate-700">Modulo:</span> en que parte del sistema ocurrio.</p>
        </div>
      </Card>

      <Card title="Historial">
        <div className="overflow-hidden rounded-3xl border border-slate-200">
          <table className="min-w-full border-collapse bg-white text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-2">Fecha</th>
                <th className="px-4 py-2">Usuario</th>
                <th className="px-4 py-2">Nivel</th>
                <th className="px-4 py-2">Modulo</th>
                <th className="px-4 py-2">Accion</th>
                <th className="px-4 py-2">Tabla</th>
                <th className="px-4 py-2">Registro</th>
                <th className="px-4 py-2">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" onClick={() => setSelected(row)}>
                  <td className="px-4 py-2">{row.fecha}</td>
                  <td className="px-4 py-2">{row.nombre_completo || row.username || "-"}</td>
                  <td className="px-4 py-2">
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badgeClass(row.nivel)}`}>{getLevelLabel(row.nivel)}</span>
                  </td>
                  <td className="px-4 py-2">{getModuleLabel(row.modulo)}</td>
                  <td className="px-4 py-2 font-medium text-slate-700">{getActionLabel(row.accion)}</td>
                  <td className="px-4 py-2">{row.tabla}</td>
                  <td className="px-4 py-2">{row.registro_id || "-"}</td>
                  <td className="px-4 py-2">{parseDetail(row.detalle)?.resumen || (row.detalle ? "Ver detalle" : "-")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-[0_8px_20px_rgba(15,23,42,0.04)]">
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
      </Card>

      <Modal open={Boolean(selected)} title="Detalle de historial" onClose={() => setSelected(null)} width="max-w-3xl">
        {selected ? (
          <div className="space-y-4">
            {(() => {
              const detail = parseDetail(selected.detalle);
              return (
                <>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Fecha</p>
                <p className="mt-1 font-medium text-slate-800">{selected.fecha}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Usuario</p>
                <p className="mt-1 font-medium text-slate-800">{selected.nombre_completo || selected.username || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Accion</p>
                <p className="mt-1 font-medium text-slate-800">{getActionLabel(selected.accion)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Nivel</p>
                <p className="mt-1"><span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badgeClass(selected.nivel)}`}>{getLevelLabel(selected.nivel)}</span></p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Tabla</p>
                <p className="mt-1 font-medium text-slate-800">{selected.tabla}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Modulo</p>
                <p className="mt-1 font-medium text-slate-800">{getModuleLabel(selected.modulo)}</p>
              </div>
            </div>

            {detail?.resumen ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-sm font-medium text-slate-700">{detail.resumen}</p>
              </div>
            ) : null}

            {Array.isArray(detail?.cambios) && detail.cambios.length ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <table className="min-w-full border-collapse text-sm">
                  <thead className="bg-slate-50 text-left text-slate-600">
                    <tr>
                      <th className="px-4 py-2">Campo</th>
                      <th className="px-4 py-2">Antes</th>
                      <th className="px-4 py-2">Despues</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.cambios.map((change) => (
                      <tr key={`${change.campo}-${change.etiqueta}`} className="border-t border-slate-100">
                        <td className="px-4 py-2 font-medium text-slate-700">{change.etiqueta}</td>
                        <td className="px-4 py-2 text-slate-600">{JSON.stringify(change.antes ?? null)}</td>
                        <td className="px-4 py-2 text-slate-600">{JSON.stringify(change.despues ?? null)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Detalle JSON</p>
              <pre className="mt-2 overflow-auto rounded-3xl bg-slate-950 p-5 text-xs text-slate-100">
                {selected.detalle || "{}"}
              </pre>
            </div>
                </>
              );
            })()}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
