import { forwardRef } from "react";

export const Select = forwardRef(function Select({ className = "", style, ...props }, ref) {
  const defaultClassName =
    "w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-10 text-slate-800 outline-none transition focus:border-brand-500 focus:bg-white";

  return (
    <select
      ref={ref}
      {...props}
      style={className ? { paddingRight: 36, ...style } : style}
      className={className ? `w-full text-slate-800 outline-none ${className}` : defaultClassName}
    />
  );
});
