import { useEffect, useState } from "react";
import { ChevronsLeft, ChevronsRight, Clock3, DatabaseBackup, FolderOpen, HardDrive, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Select } from "../components/ui/Select";

function StatusTile({ icon: Icon, label, value, tone = "blue" }) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    slate: "bg-slate-50 text-slate-700"
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
      <div className={`mb-3 grid h-10 w-10 place-items-center rounded-xl ${tones[tone] || tones.blue}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-semibold text-brand-900">{value}</p>
    </div>
  );
}

function MaintenanceAction({ icon: Icon, title, actionLabel, variant = "secondary", onClick }) {
  const primary = variant === "primary";

  return (
    <div className="group rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-blue-100 hover:shadow-[0_16px_34px_rgba(37,99,235,0.09)]">
      <div className="flex items-start gap-3">
        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
            primary ? "bg-blue-600 text-white shadow-[0_10px_22px_rgba(37,99,235,0.22)]" : "bg-blue-50 text-blue-700"
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-brand-900">{title}</h3>
        </div>
      </div>
      <Button
        type="button"
        variant={primary ? "primary" : "secondary"}
        className={`mt-4 flex h-10 w-full items-center justify-center rounded-xl px-3 py-0 text-sm font-semibold ${
          primary
            ? "shadow-[0_10px_22px_rgba(24,74,115,0.22)] hover:shadow-[0_0_0_3px_rgba(102,178,255,0.18)]"
            : "bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
        }`}
        onClick={onClick}
      >
        {actionLabel}
      </Button>
    </div>
  );
}

export function ConfiguracionPage() {
  const [info, setInfo] = useState(null);
  const [backups, setBackups] = useState([]);
  const [message, setMessage] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  async function loadData() {
    const [infoResponse, backupResponse] = await Promise.all([window.api.app.info(), window.api.app.listBackups()]);
    setInfo(infoResponse.data);
    setBackups(backupResponse.data || []);
    setCurrentPage(1);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleBackup() {
    const response = await window.api.app.backupDb();
    setMessage(`Backup creado en: ${response.path}`);
    await loadData();
  }

  async function openLocation(target) {
    if (!target) return;
    await window.api.app.openLocation(target);
  }

  useEffect(() => {
    setCurrentPage(1);
  }, [rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(backups.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const visibleBackups = backups.slice(startIndex, startIndex + rowsPerPage);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Estado operativo">
          {info ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <StatusTile icon={ShieldCheck} label="Sistema" value={`Version ${info.version}`} tone="blue" />
              <StatusTile
                icon={DatabaseBackup}
                label="Ultimo backup"
                value={info.lastBackupAt ? new Date(info.lastBackupAt).toLocaleString() : "Sin respaldo registrado"}
                tone={info.lastBackupAt ? "emerald" : "amber"}
              />
              <StatusTile
                icon={Clock3}
                label="Backup automatico"
                value={`${String(info.automaticBackupHour).padStart(2, "0")}:00 diario`}
                tone="slate"
              />
              <StatusTile icon={HardDrive} label="Retencion" value={`${info.backupRetentionDays} dias protegidos`} tone="slate" />
              <StatusTile icon={LockKeyhole} label="Proteccion local" value="Sesion y datos cifrados" tone="emerald" />
            </div>
          ) : (
            <p className="text-sm text-slate-500">Cargando informacion...</p>
          )}
        </Card>

        <Card title="Mantenimiento">
          <div className="grid gap-4 sm:grid-cols-2">
            <MaintenanceAction
              icon={DatabaseBackup}
              title="Respaldo inmediato"
              actionLabel="Crear backup"
              variant="primary"
              onClick={handleBackup}
            />
            <MaintenanceAction
              icon={FolderOpen}
              title="Reportes generados"
              actionLabel="Abrir reportes"
              onClick={() => openLocation("reports")}
            />
            <MaintenanceAction
              icon={FolderOpen}
              title="Backups disponibles"
              actionLabel="Abrir backups"
              onClick={() => openLocation("backups")}
            />
            <MaintenanceAction
              icon={HardDrive}
              title="Base local"
              actionLabel="Abrir ubicacion"
              onClick={() => openLocation("database")}
            />
            {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          </div>
        </Card>
      </div>

      <Card title="Historial de backups">
        {backups.length ? (
          <div className="overflow-hidden rounded-3xl border border-slate-200">
            <table className="min-w-full border-collapse text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-4 py-2">Archivo</th>
                  <th className="px-4 py-2">Fecha</th>
                  <th className="px-4 py-2">Tamano</th>
                  <th className="px-4 py-2">Accion</th>
                </tr>
              </thead>
              <tbody>
                {visibleBackups.map((backup) => (
                  <tr key={backup.path} className="border-t border-slate-100">
                    <td className="px-4 py-2">{backup.name}</td>
                    <td className="px-4 py-2">{new Date(backup.updatedAt).toLocaleString()}</td>
                    <td className="px-4 py-2">{(Number(backup.size || 0) / 1024).toFixed(1)} KB</td>
                    <td className="px-4 py-2">
                      <Button type="button" variant="secondary" onClick={() => window.api.app.openBackup(backup.name)}>
                        Abrir
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Todavia no hay backups registrados.</p>
        )}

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
    </div>
  );
}
