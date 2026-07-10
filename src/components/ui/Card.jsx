export function Card({ title, subtitle, children }) {
  return (
    <section className="rounded-[28px] bg-white p-6 shadow-panel">
      {(title || subtitle) && (
        <div className="mb-5">
          {title ? <h2 className="text-xl font-semibold text-brand-900">{title}</h2> : null}
          {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
        </div>
      )}
      {children}
    </section>
  );
}
