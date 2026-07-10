import { forwardRef } from "react";

export const Input = forwardRef(function Input({ className = "", ...props }, ref) {
  const defaultClassName =
    "w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-800 outline-none transition focus:border-brand-500 focus:bg-white";

  return (
    <input
      ref={ref}
      {...props}
      className={className ? `w-full text-slate-800 outline-none ${className}` : defaultClassName}
    />
  );
});
