export function normalizePeruMobile(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const localNumber = digits.startsWith("51") && digits.length > 9 ? digits.slice(2) : digits;
  return localNumber.slice(0, 9);
}

export function isValidPeruMobile(value) {
  return /^9\d{8}$/.test(normalizePeruMobile(value));
}

export function formatPeruMobileForSave(value) {
  const localNumber = normalizePeruMobile(value);
  return localNumber ? `+51${localNumber}` : "";
}

export function PhoneInput({ value, onValueChange, className = "", ...props }) {
  const localNumber = normalizePeruMobile(value);

  return (
    <div className={`flex h-12 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 text-slate-800 transition focus-within:border-brand-500 focus-within:bg-white ${className}`}>
      <span className="grid min-w-[58px] place-items-center border-r border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600">
        +51
      </span>
      <input
        {...props}
        type="tel"
        inputMode="numeric"
        maxLength={9}
        value={localNumber}
        onChange={(event) => onValueChange?.(normalizePeruMobile(event.target.value))}
        className="min-w-0 flex-1 bg-transparent px-4 text-sm text-slate-800 outline-none placeholder:text-slate-400"
        placeholder="974434345"
      />
    </div>
  );
}
