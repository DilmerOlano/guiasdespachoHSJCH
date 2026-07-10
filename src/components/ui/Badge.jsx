const styles = {
  Registrada: "bg-slate-200 text-slate-700",
  Impresa: "bg-amber-100 text-amber-700",
  Entregada: "bg-emerald-100 text-emerald-700",
  Anulada: "bg-rose-100 text-rose-700",
  ADMIN: "bg-brand-100 text-brand-900",
  ASISTENTE: "bg-sky-100 text-sky-700",
  Activo: "bg-emerald-100 text-emerald-700",
  Inactivo: "bg-rose-100 text-rose-700"
};

export function Badge({ children }) {
  const label = String(children);
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ${styles[label] || "bg-slate-200 text-slate-700"}`}>{label}</span>;
}
