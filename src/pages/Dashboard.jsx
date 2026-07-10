import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BarChart3, ClipboardCheck, FileStack, Medal, Printer, ShieldX, Truck } from "lucide-react";
import { Badge } from "../components/ui/Badge";

function statusBadge(estado) {
  return <Badge>{estado}</Badge>;
}

function MetricCard({ title, value, detail, icon: Icon, tone }) {
  const tones = {
    blue: {
      icon: "bg-blue-100 text-blue-600 shadow-blue-200/60",
      border: "rgba(59,130,246,0.36)",
      glow: "0 18px 42px rgba(37,99,235,0.12), 0 0 0 1px rgba(59,130,246,0.22), inset 0 0 18px rgba(59,130,246,0.08)",
      hoverGlow: "0 22px 54px rgba(37,99,235,0.2), 0 0 0 1px rgba(59,130,246,0.42), inset 0 0 22px rgba(59,130,246,0.1)",
      aura: "from-blue-500/10 via-sky-300/5 to-transparent",
      value: "text-blue-700"
    },
    amber: {
      icon: "bg-amber-100 text-amber-600 shadow-amber-200/60",
      border: "rgba(245,158,11,0.38)",
      glow: "0 18px 42px rgba(245,158,11,0.12), 0 0 0 1px rgba(245,158,11,0.22), inset 0 0 18px rgba(245,158,11,0.08)",
      hoverGlow: "0 22px 54px rgba(245,158,11,0.2), 0 0 0 1px rgba(245,158,11,0.42), inset 0 0 22px rgba(245,158,11,0.1)",
      aura: "from-amber-400/12 via-orange-300/5 to-transparent",
      value: "text-amber-600"
    },
    emerald: {
      icon: "bg-emerald-100 text-emerald-600 shadow-emerald-200/60",
      border: "rgba(16,185,129,0.38)",
      glow: "0 18px 42px rgba(16,185,129,0.12), 0 0 0 1px rgba(16,185,129,0.22), inset 0 0 18px rgba(16,185,129,0.08)",
      hoverGlow: "0 22px 54px rgba(16,185,129,0.2), 0 0 0 1px rgba(16,185,129,0.42), inset 0 0 22px rgba(16,185,129,0.1)",
      aura: "from-emerald-400/12 via-teal-300/5 to-transparent",
      value: "text-emerald-600"
    },
    rose: {
      icon: "bg-rose-100 text-rose-600 shadow-rose-200/60",
      border: "rgba(244,63,94,0.36)",
      glow: "0 18px 42px rgba(244,63,94,0.12), 0 0 0 1px rgba(244,63,94,0.22), inset 0 0 18px rgba(244,63,94,0.08)",
      hoverGlow: "0 22px 54px rgba(244,63,94,0.2), 0 0 0 1px rgba(244,63,94,0.42), inset 0 0 22px rgba(244,63,94,0.1)",
      aura: "from-rose-400/12 via-red-300/5 to-transparent",
      value: "text-rose-600"
    }
  };
  const current = tones[tone];

  return (
    <section
      className="group relative min-h-[112px] overflow-hidden rounded-[24px] border bg-white/95 px-4 py-3.5 transition duration-300 hover:-translate-y-0.5"
      style={{ borderColor: current.border, boxShadow: current.glow }}
      onMouseEnter={(event) => {
        event.currentTarget.style.boxShadow = current.hoverGlow;
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.boxShadow = current.glow;
      }}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${current.aura}`} />
      <div className="relative grid grid-cols-[46px_1fr] items-center gap-3">
        <div className={`grid h-10 w-10 place-items-center rounded-[18px] shadow-lg ring-1 ring-white/70 ${current.icon}`}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
        </div>
        <div>
          <p className="text-[0.95rem] font-semibold text-slate-700">{title}</p>
        </div>
      </div>
      <p className={`relative mt-2 text-[2rem] font-semibold leading-none tracking-tight ${current.value}`}>{value}</p>
      {detail ? <p className="relative mt-1 text-xs leading-4 text-slate-500">{detail}</p> : null}
    </section>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [metricas, setMetricas] = useState({
    total_guias: 0,
    guias_impresas: 0,
    guias_entregadas: 0,
    guias_anuladas: 0,
    valor_total: 0,
    establecimientos_activos: 0
  });
  const [latest, setLatest] = useState([]);
  const [ranking, setRanking] = useState([]);
  const latestLimit = 4;
  const rankingLimit = 4;

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const response = await window.api.reportes.dashboard({});
      if (!active) return;
      setMetricas(response.metricas);
      setLatest((response.rows || []).slice(0, latestLimit));
      setRanking((response.ranking || []).slice(0, rankingLimit));
    }

    loadDashboard();
    const refreshTimer = window.setInterval(loadDashboard, 5000);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, []);

  return (
    <div className="space-y-4">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard title="Guias totales" value={metricas.total_guias} detail="" icon={FileStack} tone="blue" />
        <MetricCard title="Guias impresas" value={metricas.guias_impresas} detail="" icon={Printer} tone="amber" />
        <MetricCard title="Guias entregadas" value={metricas.guias_entregadas} detail="" icon={Truck} tone="emerald" />
        <MetricCard title="Guias anuladas" value={metricas.guias_anuladas} detail="" icon={ShieldX} tone="rose" />
        <MetricCard title="Destino" value={metricas.establecimientos_activos} detail="" icon={ClipboardCheck} tone="blue" />
      </section>

      <section className="grid items-stretch gap-4 xl:grid-cols-[1.38fr_0.62fr]">
        <section className="relative flex min-h-[520px] flex-col overflow-hidden rounded-[28px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.96)_100%)] p-4 shadow-[0_20px_48px_rgba(15,23,42,0.08)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.10),transparent_62%)]" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative">
              <h2 className="text-xl font-semibold tracking-tight text-brand-900">Ultimas guias</h2>
            </div>
            <div className="relative flex flex-wrap gap-2">
              <button type="button" onClick={() => navigate("/reportes")} className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/90 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:border-blue-200 hover:bg-blue-100">
                Reportes
                <BarChart3 className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => navigate("/nueva-guia")} className="rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(24,74,115,0.22)] transition hover:-translate-y-0.5 hover:bg-brand-900">
                Nueva guia
              </button>
              <button type="button" onClick={() => navigate("/listado")} className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700">
                Ir al listado
              </button>
            </div>
          </div>

          <div className="relative mt-5 flex-1 overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_14px_32px_rgba(15,23,42,0.05)]">
            <table className="min-w-full border-collapse text-sm">
              <thead className="bg-slate-50/95 text-left text-[0.68rem] uppercase tracking-[0.18em] text-slate-500">
                <tr>
                  <th className="px-4 py-2">Guia</th>
                  <th className="px-4 py-2">Destino</th>
                  <th className="px-4 py-2">Recepcionista</th>
                  <th className="px-4 py-2">Estado</th>
                  <th className="px-4 py-2">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {latest.length ? (
                  latest.map((row) => (
                    <tr key={row.id} className="border-t border-slate-100/90 transition hover:bg-blue-50/40">
                      <td className="px-4 py-2 font-semibold text-slate-800">{row.nro_guia || `REG-${row.id}`}</td>
                      <td className="px-4 py-2 text-slate-600">{row.destino_nombre}</td>
                      <td className="px-4 py-2 text-slate-600">{row.recepcionista || "-"}</td>
                      <td className="px-4 py-2">{statusBadge(row.estado)}</td>
                      <td className="px-4 py-2 text-slate-500">{row.fecha_emision || "-"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-4 py-8 text-center text-slate-500">
                      Aun no hay guias registradas en el sistema.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <button type="button" onClick={() => navigate("/listado")} className="mx-auto mt-5 flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50">
            Ver todas las guias
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>

        <section className="relative flex min-h-[520px] flex-col overflow-hidden rounded-[28px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.96)_100%)] p-4 shadow-[0_20px_48px_rgba(15,23,42,0.08)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.10),transparent_62%)]" />
          <div className="relative">
            <h2 className="text-xl font-semibold tracking-tight text-brand-900">Ranking destino</h2>
          </div>
          <div className="mt-5 flex flex-1 flex-col gap-2.5">
            {ranking.length ? (
              ranking.map((row, index) => (
                <div key={row.nombre} className="flex min-h-[72px] items-center gap-3 rounded-[22px] border border-slate-100 bg-white/90 px-4 py-2.5 shadow-[0_10px_24px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-blue-100 hover:bg-blue-50/50 hover:shadow-[0_16px_34px_rgba(37,99,235,0.10)]">
                  <div className="grid h-10 w-10 place-items-center rounded-2xl border border-amber-200 bg-gradient-to-b from-white to-slate-50 text-amber-500 shadow-sm">
                    <Medal className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-800">
                      {index + 1}. {row.nombre}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-3 py-1.5 text-right">
                    <p className="text-lg font-semibold tracking-tight text-brand-900">{row.total_guias}</p>
                    <p className="text-[0.64rem] font-semibold uppercase tracking-[0.12em] text-slate-400">Guias</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Todavia no hay datos suficientes para el ranking.</p>
            )}
          </div>
          <button type="button" onClick={() => navigate("/reportes")} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-brand-700 transition hover:bg-blue-50">
            Ver ranking completo
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </section>
    </div>
  );
}
