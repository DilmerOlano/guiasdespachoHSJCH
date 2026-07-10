export function Button({ variant = "primary", className = "", ...props }) {
  const styles = {
    primary: "bg-brand-700 text-white hover:bg-brand-900",
    secondary: "bg-slate-200 text-slate-800 hover:bg-slate-300",
    success: "bg-emerald-600 text-white hover:bg-emerald-700",
    danger: "bg-rose-600 text-white hover:bg-rose-700"
  };

  return (
    <button
      {...props}
      className={`rounded-2xl px-4 py-3 text-sm font-medium transition ${styles[variant]} ${className}`}
    />
  );
}
