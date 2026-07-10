export function Modal({ open, title, children, onClose, width = "max-w-4xl" }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-6">
      <div className={`w-full ${width} rounded-[32px] bg-white p-6 shadow-2xl`}>
        <div className="mb-5 flex items-center justify-between gap-4">
          <h3 className="text-2xl font-semibold text-brand-900">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-full bg-slate-100 px-3 py-2 text-sm text-slate-600 hover:bg-slate-200">
            Cerrar
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
