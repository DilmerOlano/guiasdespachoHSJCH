import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Building2,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Download,
  FileDown,
  FileSpreadsheet,
  ListChecks,
  Package,
  RefreshCw,
  Trophy
} from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Select } from "../components/ui/Select";

const defaultFilters = {
  mes: "",
  anio: "",
  destino_id: "",
  estado: ""
};

const monthOptions = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre"
];

const monthShortLabels = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

function formatNumber(value) {
  return new Intl.NumberFormat("es-PE").format(Number(value || 0));
}

function categoryTone(category = "") {
  const normalized = String(category || "").trim().toLowerCase();
  if (normalized.includes("medic")) return "bg-emerald-50 text-emerald-700";
  if (normalized.includes("insumo")) return "bg-blue-50 text-blue-700";
  if (normalized.includes("equipo")) return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

function FilterSelect({ className = "", children, ...props }) {
  return (
    <div className={`relative h-11 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:border-blue-200 hover:shadow-[0_8px_20px_rgba(37,99,235,0.06)] focus-within:border-[#66B2FF] focus-within:shadow-[0_0_0_1px_#66B2FF] ${className}`}>
      <Select
        {...props}
        className="h-full w-full appearance-none border-0 bg-transparent px-4 pr-10 text-sm font-medium text-slate-700 shadow-none focus:bg-transparent"
      >
        {children}
      </Select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex w-10 items-center justify-center border-l border-slate-100 bg-slate-50/70 text-slate-500">
        <ChevronDown className="h-4 w-4" />
      </div>
    </div>
  );
}

function DestinationFilterSelect({ options, value, onChange, placeholder = "Destino / Establecimiento" }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const selected = options.find((item) => String(item.id) === String(value));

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
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`flex h-11 w-full items-center justify-between rounded-xl border bg-white px-4 text-left text-sm font-medium text-slate-700 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition focus:outline-none ${
          open
            ? "border-[#60A5FA] shadow-[0_0_0_1px_#60A5FA]"
            : "border-slate-200 hover:border-blue-200 hover:shadow-[0_8px_20px_rgba(37,99,235,0.06)]"
        }`}
      >
        <span className="truncate">{selected?.nombre || placeholder}</span>
        <span className="ml-3 flex h-10 w-10 items-center justify-center border-l border-slate-100 bg-slate-50/70 text-slate-500">
          <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180 text-blue-600" : ""}`} />
        </span>
      </button>

      {open ? (
        <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-[270px] max-w-[calc(100vw-3rem)] rounded-xl border border-slate-200 bg-white py-1 shadow-[0_18px_36px_rgba(15,23,42,0.14)]">
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className={`flex w-full items-center px-4 py-2 text-left text-sm transition ${
              !value ? "bg-[#2563EB] font-semibold text-white" : "text-slate-700 hover:bg-[#EAF2FF] hover:text-[#1E3A8A]"
            }`}
          >
            {placeholder}
          </button>

          <div className="max-h-[440px] overflow-y-auto">
            {options.map((item) => {
              const active = String(item.id) === String(value);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChange(String(item.id));
                    setOpen(false);
                  }}
                  className={`flex w-full items-center px-4 py-2 text-left text-sm transition ${
                    active ? "bg-[#2563EB] font-semibold text-white" : "text-slate-700 hover:bg-[#EAF2FF] hover:text-[#1E3A8A]"
                  }`}
                >
                  <span className="truncate">{item.nombre}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MiniLine({ color = "#0066FF" }) {
  return (
    <svg viewBox="0 0 110 44" className="h-[24px] w-full" aria-hidden="true">
      <path d="M4 36 L20 30 L35 34 L49 18 L64 28 L79 12 L95 20 L106 8" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 36 L20 30 L35 34 L49 18 L64 28 L79 12 L95 20 L106 8 L106 44 L4 44 Z" fill={color} opacity="0.1" />
    </svg>
  );
}

function MiniBars({ color = "#8B5CF6" }) {
  const heights = [12, 18, 10, 24, 30, 22, 36, 27];
  return (
    <svg viewBox="0 0 110 44" className="h-[24px] w-full" aria-hidden="true">
      {heights.map((height, index) => (
        <rect key={index} x={8 + index * 12} y={40 - height} width="7" height={height} rx="3" fill={color} opacity={index < 3 ? 0.35 : 0.85} />
      ))}
    </svg>
  );
}

function KpiCard({ icon: Icon, title, value, color, chart = "line", growth = "Actual" }) {
  return (
    <section className="group relative min-h-[88px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition duration-300 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_16px_34px_rgba(37,99,235,0.09)]">
      <div className="pointer-events-none absolute -right-7 -top-9 h-20 w-20 rounded-full opacity-10 blur-2xl transition group-hover:opacity-20" style={{ backgroundColor: color }} />
      <div className="flex items-start justify-between gap-2.5">
        <div className="grid h-8 w-8 place-items-center rounded-xl ring-1 ring-white/80" style={{ backgroundColor: `${color}14`, color }}>
          <Icon className="h-4 w-4" />
        </div>
        <span className="rounded-full bg-slate-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{growth}</span>
      </div>
      <div className="relative mt-1.5 grid grid-cols-[1fr_74px] items-end gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{title}</p>
          <p className="mt-1 text-[21px] font-bold leading-none tracking-tight text-[#1F2A3C]">{formatNumber(value)}</p>
        </div>
        <div className="self-end">{chart === "bars" ? <MiniBars color={color} /> : <MiniLine color={color} />}</div>
      </div>
    </section>
  );
}

function formatPeriod(period = "") {
  const [year, month] = String(period).split("-");
  return month && year ? `${month}/${year}` : period || "-";
}

function formatMonthShort(period = "") {
  const parsed = parseMonthKey(period);
  return parsed ? monthShortLabels[parsed.monthIndex] : period || "-";
}

function monthKey(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

function parseMonthKey(period = "") {
  const [year, month] = String(period).split("-").map(Number);
  if (!year || !month) return null;
  return { year, monthIndex: month - 1 };
}

function addMonths(period, amount) {
  const parsed = parseMonthKey(period);
  if (!parsed) return period;
  const date = new Date(parsed.year, parsed.monthIndex + amount, 1);
  return monthKey(date.getFullYear(), date.getMonth());
}

function buildMonthlyRows(rows, filters = {}) {
  const values = new Map(rows.map((row) => [row.periodo, Number(row.total_bultos || 0)]));
  const periods = rows.map((row) => row.periodo).filter(Boolean).sort();

  if (filters.anio) {
    return Array.from({ length: 12 }).map((_, index) => {
      const periodo = monthKey(Number(filters.anio), index);
      return { periodo, label: formatMonthShort(periodo), value: values.get(periodo) || 0 };
    });
  }

  if (!periods.length) return [];

  let start = periods[0];
  let end = periods[periods.length - 1];
  if (start === end) {
    start = addMonths(end, -5);
  }

  const result = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 36) {
    result.push({ periodo: cursor, label: formatMonthShort(cursor), value: values.get(cursor) || 0 });
    cursor = addMonths(cursor, 1);
    guard += 1;
  }

  return result;
}

function BultosEvolutionChart({ rows, filters }) {
  const [viewMode, setViewMode] = useState("area");
  const chartRows = buildMonthlyRows(rows, filters);
  const total = chartRows.reduce((sum, row) => sum + row.value, 0);
  const maxValue = Math.max(...chartRows.map((row) => row.value), 1);
  const best = chartRows.reduce((current, row) => (row.value > current.value ? row : current), { label: "-", value: 0 });
  const width = 920;
  const height = 208;
  const padding = { top: 30, right: 56, bottom: 42, left: 64 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const points = chartRows.map((row, index) => {
    const divisor = Math.max(chartRows.length - 1, 1);
    const x = padding.left + (index / divisor) * chartWidth;
    const y = padding.top + chartHeight - (row.value / maxValue) * chartHeight;
    return { ...row, x, y };
  });
  const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`
    : "";
  const gridValues = [1, 0.75, 0.5, 0.25, 0];
  const barWidth = Math.max(18, Math.min(42, chartWidth / Math.max(points.length * 1.8, 1)));

  const modeButtons = [
    { id: "bars", label: "Barras", icon: <BarChart3 className="h-3.5 w-3.5" /> },
    {
      id: "line",
      label: "Linea",
      icon: (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M2 11.5 L6 8 L9 9.2 L13.5 4.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    },
    {
      id: "area",
      label: "Area",
      icon: (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M2 11.5 L6 8 L9 9.2 L13.5 4.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M2 11.5 L13.5 11.5 L13.5 4.8 L9 9.2 L6 8 Z" fill="currentColor" opacity="0.18" />
        </svg>
      )
    }
  ];

  return (
    <section className="h-[320px] rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_22px_rgba(15,23,42,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-emerald-600" />
          <h2 className="text-base font-semibold text-[#1F2A3C]">Evolucion de bultos por periodo</h2>
        </div>
        <div className="inline-flex items-center gap-1.5">
          {modeButtons.map((button) => {
            const active = viewMode === button.id;
            return (
              <button
                key={button.id}
                type="button"
                title={button.label}
                aria-label={button.label}
                onClick={() => setViewMode(button.id)}
                className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                  active
                    ? "text-blue-600"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                {button.icon}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 h-[224px] rounded-2xl bg-white px-1 py-1">
        {points.length ? (
          <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" role="img" aria-label="Evolucion de bultos por periodo">
            <defs>
              <linearGradient id="bultosLineGradient" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#15803D" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="bultosAreaGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.04" />
              </linearGradient>
              <filter id="bultosGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="1.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {gridValues.map((ratio) => {
              const y = padding.top + chartHeight * (1 - ratio);
              const label = Math.round(maxValue * ratio);
              return (
                <g key={ratio}>
                  <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="#E8EEF5" strokeWidth="1" />
                  <text x={padding.left - 10} y={y + 4} textAnchor="end" className="fill-slate-400 text-[11px] font-semibold">
                    {formatNumber(label)}
                  </text>
                </g>
              );
            })}

            {viewMode === "area" && areaPath ? (
              <path d={areaPath} fill="url(#bultosAreaGradient)" stroke="none" />
            ) : null}

            {(viewMode === "line" || viewMode === "area") && linePath ? (
              <path d={linePath} fill="none" stroke="url(#bultosLineGradient)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter="url(#bultosGlow)" />
            ) : null}

            {viewMode === "bars"
              ? points.map((point, index) => {
                  const barHeight = padding.top + chartHeight - point.y;
                  const x = point.x - barWidth / 2;
                  const y = point.y;
                  return (
                    <rect
                      key={`${point.periodo}-bar-${index}`}
                      x={x}
                      y={y}
                      width={barWidth}
                      height={Math.max(4, barHeight)}
                      rx="7"
                      fill={point.value === best.value && best.value > 0 ? "#059669" : "#93C5FD"}
                      opacity={point.value === 0 ? 0.4 : 0.95}
                    />
                  );
                })
              : null}

            {points.map((point, index) => {
              const isBest = point.value === best.value && best.value > 0;
              const anchorY = viewMode === "bars" ? point.y : point.y;
              const labelY = Math.max(14, anchorY - 13 - (index % 2 === 0 ? 0 : 8));
              const labelText = `${formatNumber(point.value)}`;
              return (
                <g key={`${point.periodo}-${index}`}>
                  {viewMode === "bars" ? null : (
                    <circle cx={point.x} cy={point.y} r={isBest ? 5.2 : 4.2} fill="#ffffff" stroke={isBest ? "#047857" : "#059669"} strokeWidth="2.6" />
                  )}
                  <text x={point.x} y={labelY + 4} textAnchor="middle" className="fill-emerald-700 text-[11px] font-bold">
                    {labelText}
                  </text>
                  <text x={point.x} y={height - 10} textAnchor="middle" className="fill-slate-400 text-[10px] font-semibold">
                    {point.label}
                  </text>
                </g>
              );
            })}

            <text x={padding.left + chartWidth / 2} y={height - 1} textAnchor="middle" className="fill-slate-400 text-[10px] font-semibold">
              Eje horizontal: meses del periodo filtrado
            </text>
          </svg>
        ) : (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No hay datos de bultos para construir la evolucion.</p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm font-semibold text-slate-600">
        <span>{`Total bultos: ${formatNumber(total)}`}</span>
        <span>{`Mayor periodo: ${best.label} (${formatNumber(best.value)})`}</span>
      </div>
    </section>
  );
}

function EstadoDonutChart({ rows }) {
  const total = rows.reduce((sum, row) => sum + Number(row.total || 0), 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <section className="h-[292px] rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_22px_rgba(15,23,42,0.06)]">
      <div className="flex items-center gap-2">
        <ListChecks className="h-4 w-4 text-blue-600" />
        <h2 className="text-base font-semibold text-[#1F2A3C]">Estado de guias</h2>
      </div>

      <div className="mt-4 grid h-[216px] gap-4 xl:grid-cols-[150px_1fr] xl:items-center">
        <div className="relative mx-auto grid h-[136px] w-[136px] place-items-center">
          <svg viewBox="0 0 160 160" className="h-[136px] w-[136px] -rotate-90" aria-hidden="true">
            <circle cx="80" cy="80" r={radius} fill="none" stroke="#E5EAF1" strokeWidth="16" />
            {rows.map((row) => {
              const value = Number(row.total || 0);
              const segment = total ? (value / total) * circumference : 0;
              const circle = (
                <circle
                  key={row.estado}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={row.color}
                  strokeWidth="16"
                  strokeDasharray={`${segment} ${circumference - segment}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="round"
                />
              );
              offset += segment;
              return circle;
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-[26px] font-semibold leading-none text-[#1F2A3C]">{total}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Guias</p>
            </div>
          </div>
        </div>

        <div className="max-h-[196px] space-y-2 overflow-hidden">
          {rows.map((row) => (
            <div key={row.estado} className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 transition hover:border-blue-100 hover:bg-blue-50/50">
              <div className="flex items-center gap-3">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: row.color }} />
                <span className="text-sm font-semibold text-slate-700">{row.estado}</span>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-[#1F2A3C]">{row.total}</p>
                <p className="text-[11px] text-slate-500">{total ? `${Math.round((row.total / total) * 100)}%` : "0%"}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ReportesPage() {
  const [filters, setFilters] = useState(defaultFilters);
  const [destinos, setDestinos] = useState([]);
  const [data, setData] = useState({ metricas: null, ranking: [], evolucion: [], productosDestacados: [], productosDetalle: [], rows: [] });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const filtersRef = useRef(defaultFilters);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  async function loadDashboard(nextFilters = filters) {
    setLoading(true);
    try {
      const response = await window.api.reportes.dashboard(nextFilters);
      setData(response);
      setPage(1);
      setError("");
      setLastUpdated(new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    } catch (err) {
      setError(err?.message || "No se pudo actualizar la informacion de reportes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    window.api.destinos.listar({}).then((response) => setDestinos(response.data));
    loadDashboard(defaultFilters);

    const timer = window.setInterval(() => {
      loadDashboard(filtersRef.current);
    }, 8000);

    return () => window.clearInterval(timer);
  }, []);

  async function handleExportExcel() {
    const response = await window.api.reportes.exportarExcel(filters);
    await window.api.app.openFile(response.path);
    setMessage(`Excel generado en ${response.path}`);
    setExportOpen(false);
  }

  async function handleExportPdf() {
    const response = await window.api.reportes.exportarPdf(filters);
    await window.api.app.openFile(response.path);
    setMessage(`PDF generado en ${response.path}`);
    setExportOpen(false);
  }

  const metricas = data.metricas || {};
  const totalRows = (data.rows || []).length;
  const totalPages = Math.max(1, Math.ceil((data.rows || []).length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const visibleRows = (data.rows || []).slice(startIndex, startIndex + rowsPerPage);
  const estadoDistribucion = useMemo(() => {
    const colors = {
      Registrada: "#94A3B8",
      Impresa: "#FFC107",
      Entregada: "#4CAF50",
      Anulada: "#F44336"
    };
    const counts = new Map([
      ["Registrada", 0],
      ["Impresa", 0],
      ["Entregada", 0],
      ["Anulada", 0]
    ]);
    (data.rows || []).forEach((row) => {
      counts.set(row.estado, (counts.get(row.estado) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([estado, total]) => ({ estado, total, color: colors[estado] || "#CBD5E1" }))
      .filter((row) => row.total > 0);
  }, [data.rows]);

  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#fbfdff_100%)] p-6 shadow-[0_18px_46px_rgba(15,23,42,0.07)]">
      <div className="space-y-4">
        <section className="overflow-visible rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
          <div className="grid gap-3 xl:grid-cols-[126px_126px_minmax(210px,1fr)_126px_252px] xl:items-center">
            <FilterSelect value={filters.mes} onChange={(event) => setFilters((prev) => ({ ...prev, mes: event.target.value }))}>
              <option value="">Mes</option>
              {Array.from({ length: 12 }).map((_, index) => (
                <option key={index + 1} value={String(index + 1).padStart(2, "0")}>
                  {monthOptions[index]}
                </option>
              ))}
            </FilterSelect>

            <FilterSelect value={filters.anio} onChange={(event) => setFilters((prev) => ({ ...prev, anio: event.target.value }))}>
              <option value="">Año</option>
              {[2026, 2025, 2024].map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </FilterSelect>

            <DestinationFilterSelect
              options={destinos}
              value={filters.destino_id}
              onChange={(nextValue) => setFilters((prev) => ({ ...prev, destino_id: nextValue }))}
            />

            <FilterSelect value={filters.estado} onChange={(event) => setFilters((prev) => ({ ...prev, estado: event.target.value }))}>
              <option value="">Estado</option>
              <option value="Registrada">Registrada</option>
              <option value="Impresa">Impresa</option>
              <option value="Entregada">Entregada</option>
              <option value="Anulada">Anulada</option>
            </FilterSelect>

            <div className="relative xl:justify-self-end">
              <div className="flex h-11 w-full overflow-visible rounded-xl border border-slate-200 bg-white p-1 shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
                <button
                  type="button"
                  onClick={() => loadDashboard(filters)}
                  disabled={loading}
                  className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1f4f7c] px-3 text-sm font-semibold text-white shadow-[0_6px_12px_rgba(31,79,124,0.22)] transition hover:bg-[#18456c] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  Actualizar
                </button>
                <button
                  type="button"
                  onClick={() => setExportOpen((current) => !current)}
                  className="ml-1 flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-blue-700"
                >
                  <Download className="h-4 w-4" />
                  Exportar
                  <ChevronDown className={`h-4 w-4 transition ${exportOpen ? "rotate-180" : ""}`} />
                </button>
              </div>

              {exportOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] z-20 w-[176px] rounded-xl border border-slate-200 bg-white p-2 shadow-[0_18px_36px_rgba(15,23,42,0.14)]">
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Exportar Excel
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    <FileDown className="h-4 w-4" />
                    Exportar PDF
                  </button>
                </div>
              ) : null}
            </div>
          </div>
          {message ? <p className="mt-3 text-sm font-medium text-emerald-700">{message}</p> : null}
          {error ? <p className="mt-3 text-sm font-medium text-rose-700">{error}</p> : null}
        </section>

        <section className="grid gap-3 xl:grid-cols-4">
          <KpiCard icon={ListChecks} title="Total Guias" value={metricas.total_guias || 0} color="#0066FF" />
          <KpiCard icon={Package} title="Productos" value={metricas.total_productos || 0} color="#16A34A" growth="Items" />
          <KpiCard icon={Package} title="Bultos" value={metricas.total_bultos || 0} color="#F59E0B" growth="Total" />
          <KpiCard icon={Building2} title="Destino" value={metricas.establecimientos_activos || 0} color="#A855F7" chart="bars" growth="Activos" />
        </section>

        <section className="grid gap-4 xl:grid-cols-[0.48fr_0.52fr]">
          <section className="h-[292px] rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_22px_rgba(15,23,42,0.06)]">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-semibold text-[#1F2A3C]">Ranking por Destino</h2>
            </div>

            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(120px,0.72fr)_48px] gap-3 px-1 text-[11px] font-bold text-slate-500">
              <span>Establecimiento</span>
              <span className="text-center">Guias</span>
              <span className="text-right">Total</span>
            </div>
            <div className="mt-2 flex h-[192px] flex-col gap-1 overflow-y-auto pr-2 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
              {(data.ranking || []).map((row) => (
                <div key={row.nombre} className="grid grid-cols-[minmax(0,1fr)_minmax(120px,0.72fr)_48px] items-center gap-3 rounded-lg px-1.5 py-1 transition hover:bg-blue-50">
                  <p className="truncate text-[12px] font-semibold leading-4 text-[#1F2A3C]" title={row.nombre}>
                    {row.nombre}
                  </p>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-[#0B6FDB] shadow-[0_0_10px_rgba(37,99,235,0.16)]"
                      style={{ width: `${Math.max(10, (Number(row.total_guias || 0) / Math.max(...(data.ranking || []).map((item) => Number(item.total_guias || 0)), 1)) * 100)}%` }}
                    />
                  </div>
                  <span className="text-right text-[12px] font-bold text-[#1F2A3C]">{formatNumber(row.total_guias)}</span>
                </div>
              ))}

              {data.ranking?.length ? null : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No hay datos suficientes para construir el ranking.</p>}
            </div>

            <div className="mt-1.5 border-t border-slate-100 pt-2 text-right text-sm font-semibold text-slate-500">
              {`${(data.ranking || []).length} establecimientos`}
            </div>
          </section>
          <EstadoDonutChart rows={estadoDistribucion} />
        </section>

        <section className="grid gap-4">
          <BultosEvolutionChart rows={data.evolucion || []} filters={filters} />
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_6px_rgba(0,0,0,0.05)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-semibold text-[#1F2A3C]">Detalle filtrado</h2>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
              {formatNumber(visibleRows.length)} de {formatNumber(totalRows)} guias
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200/80">
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse bg-white text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Guia</th>
                    <th className="px-3 py-2">Fecha</th>
                    <th className="px-3 py-2">Destino</th>
                    <th className="px-3 py-2">Estado</th>
                    <th className="px-3 py-2">Productos</th>
                    <th className="px-3 py-2">Bultos</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.length ? (
                    visibleRows.map((row) => (
                      <tr key={row.id} className="border-t border-slate-100 transition hover:bg-blue-50/60">
                        <td className="px-3 py-2 font-semibold text-[#1F2A3C]">{row.nro_guia || `REG-${row.id}`}</td>
                        <td className="px-3 py-2 text-slate-600">{row.fecha_emision}</td>
                        <td className="px-3 py-2 text-slate-700">{row.destino_nombre}</td>
                        <td className="px-3 py-2">
                          <Badge>{row.estado}</Badge>
                        </td>
                        <td className="px-3 py-2 font-semibold text-[#1F2A3C]">{row.nro_item || 0}</td>
                        <td className="px-3 py-2 text-slate-600">{row.total_bultos}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="px-4 py-10 text-center text-sm text-slate-500">
                        No se encontraron guias para el filtro aplicado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <Select
                className="h-10 w-[80px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-none"
                value={String(rowsPerPage)}
                onChange={(event) => {
                  setRowsPerPage(Number(event.target.value));
                  setPage(1);
                }}
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <button type="button" disabled={safePage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-blue-600 disabled:opacity-50">
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button type="button" className="grid h-8 w-8 place-items-center rounded-md bg-[#0066FF] text-sm font-semibold text-white shadow-[0_0_16px_rgba(37,99,235,0.18)]">
                {safePage}
              </button>
              <button type="button" disabled={safePage === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-blue-600 disabled:opacity-50">
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
