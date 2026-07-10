import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { useAuthStore } from "../store/authStore";

function PasswordField({ label, value, onChange, visible, onToggle, placeholder }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-100">{label}</span>
      <div className="group flex h-12 items-center gap-3 rounded-xl border border-sky-500/35 bg-[linear-gradient(180deg,rgba(8,34,66,0.95),rgba(6,27,54,0.96))] px-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.03),0_10px_24px_rgba(0,0,0,0.18)] transition duration-300 focus-within:border-sky-300">
        <LockKeyhole className="h-5 w-5 shrink-0 text-sky-200/85" />
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full border-0 bg-transparent text-base text-white outline-none placeholder:text-slate-400"
        />
        <button
          type="button"
          aria-label={visible ? "Ocultar contrasena" : "Mostrar contrasena"}
          onClick={onToggle}
          className="rounded-full p-1.5 text-slate-300 transition hover:bg-white/5 hover:text-sky-300"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </label>
  );
}

export function CambioClavePage() {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const changePassword = useAuthStore((state) => state.changePassword);
  const logout = useAuthStore((state) => state.logout);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const requiresCurrentPassword = !user?.must_change_password;

  if (!loading && !user) {
    return <Navigate to="/login" replace />;
  }

  if (!loading && user && !user.must_change_password) {
    return <Navigate to="/dashboard" replace />;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("La confirmacion de la nueva contrasena no coincide.");
      return;
    }

    setSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setSuccess("Contrasena actualizada. Ya puedes continuar al sistema.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-[#071426] px-6 py-10 text-white">
      <div className="absolute inset-0 bg-[linear-gradient(135deg,#071426_0%,#061a33_48%,#08111f_100%)]" />
      <div className="relative w-full max-w-[460px] overflow-hidden rounded-[28px] border border-sky-400/30 bg-[linear-gradient(180deg,rgba(10,33,64,0.96),rgba(7,24,48,0.96))] p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_60px_rgba(0,0,0,0.38),0_0_38px_rgba(14,165,233,0.16)]">
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/80 to-transparent" />
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-sky-300/25 bg-sky-500/12 text-sky-300 shadow-[0_0_20px_rgba(14,165,233,0.14)]">
          <ShieldCheck className="h-8 w-8" />
        </div>

        <div className="mt-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-sky-300">Seguridad inicial</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">Actualiza tu contrasena</h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Por seguridad, la cuenta inicial de <strong>{user?.username}</strong> debe cambiar su contrasena antes de usar el sistema.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          {requiresCurrentPassword ? (
            <PasswordField
              label="Contrasena actual"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              visible={showCurrent}
              onToggle={() => setShowCurrent((current) => !current)}
              placeholder="Ingresa tu contrasena actual"
            />
          ) : null}
          <PasswordField
            label="Nueva contrasena"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            visible={showNew}
            onToggle={() => setShowNew((current) => !current)}
            placeholder="Minimo 10 caracteres"
          />
          <PasswordField
            label="Confirmar nueva contrasena"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            visible={showConfirm}
            onToggle={() => setShowConfirm((current) => !current)}
            placeholder="Repite la nueva contrasena"
          />

          <div className="rounded-2xl border border-sky-400/20 bg-slate-950/30 px-4 py-3 text-xs leading-6 text-slate-300">
            Usa una contrasena con mayuscula, minuscula y numero. Evita claves compartidas o faciles de adivinar.
          </div>

          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          {success ? <p className="text-sm text-emerald-300">{success}</p> : null}

          <button
            type="submit"
            disabled={saving}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[linear-gradient(90deg,#2287ff_0%,#2e6dff_48%,#36b7ff_100%)] text-base font-semibold text-white shadow-[0_16px_28px_rgba(37,99,235,0.28)] transition duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-75"
          >
            {saving ? "Actualizando..." : "Guardar nueva contrasena"}
          </button>

          <button
            type="button"
            onClick={() => logout()}
            className="w-full text-sm font-semibold text-slate-300 transition hover:text-white"
          >
            Cerrar sesion
          </button>
        </form>
      </div>
    </div>
  );
}
