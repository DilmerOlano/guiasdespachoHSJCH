import { useEffect, useState } from "react";
import { Eye, EyeOff, MoreHorizontal, Pencil, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";

const PASSWORD_REQUIREMENTS_TEXT = "Minimo 12 caracteres, con mayuscula, minuscula, numero, simbolo y sin espacios.";

const emptyUser = {
  username: "",
  nombre_completo: "",
  password: "",
  rol: "ASISTENTE",
  activo: true
};

function buildUsernamePreview(nombreCompleto = "") {
  const words = String(nombreCompleto)
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return "";
  return [words[0], words[1]].filter(Boolean).join(".");
}

export function UsuariosPage() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyUser);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const usernamePreview = buildUsernamePreview(form.nombre_completo);

  async function loadItems() {
    const response = await window.api.usuarios.listar();
    setItems(response.data);
  }

  useEffect(() => {
    loadItems();
  }, []);

  function openForm(item = null) {
    setEditing(item);
    setForm(item ? { ...item, password: "", activo: Boolean(item.activo) } : { ...emptyUser });
    setError("");
    setShowPassword(false);
    setOpen(true);
  }

  async function submitForm() {
    try {
      if (!String(form.nombre_completo || "").trim()) {
        throw new Error("Ingrese el nombre completo del usuario");
      }

      if (!editing && !String(form.password || "").trim()) {
        throw new Error("La contrasena es obligatoria");
      }

      if (editing) {
        await window.api.usuarios.actualizar({ ...form, id: editing.id });
      } else {
        await window.api.usuarios.crear(form);
      }
      setEditing(null);
      setForm({ ...emptyUser });
      setShowPassword(false);
      setOpen(false);
      await loadItems();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleUser(item) {
    try {
      setActiveMenuId(null);
      await window.api.usuarios.toggle(item.id);
      await loadItems();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteUser(item) {
    try {
      setDeleteError("");
      await window.api.usuarios.eliminar(item.id);
      setDeleteTarget(null);
      setActiveMenuId(null);
      await loadItems();
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] bg-white p-6 shadow-panel">
        <div className="mb-5">
          <Button type="button" onClick={() => openForm()}>
            Nuevo usuario
          </Button>
        </div>
        <div className="grid gap-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="grid min-h-[40px] items-center gap-2 rounded-lg border border-slate-100 bg-white px-3 py-1 shadow-[0_3px_8px_rgba(15,23,42,0.025)] transition hover:border-blue-100 hover:shadow-[0_8px_18px_rgba(37,99,235,0.07)] lg:grid-cols-[34px_minmax(0,1fr)_auto]"
            >
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
                <UserRound className="h-4 w-4" />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <p className="min-w-[210px] truncate text-sm font-semibold leading-none text-[#1F2A3C]">{item.nombre_completo}</p>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">@{item.username}</span>
                  <span className="flex items-center gap-1 text-sm text-slate-600">
                    <ShieldCheck className="h-4 w-4 text-slate-400" />
                    {item.rol}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-start gap-2 lg:justify-end">
                <Badge>{item.rol}</Badge>
                <Badge>{item.activo ? "Activo" : "Inactivo"}</Badge>
                <button
                  type="button"
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-sm font-semibold text-blue-700 transition hover:border-[#66B2FF] hover:bg-blue-50"
                  onClick={() => openForm(item)}
                >
                  <Pencil className="h-4 w-4" />
                  Editar
                </button>
                <div className="relative">
                  <button
                    type="button"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#66B2FF] hover:text-blue-600"
                    onClick={() => setActiveMenuId((current) => (current === item.id ? null : item.id))}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>

                  {activeMenuId === item.id ? (
                    <div className="absolute right-0 top-10 z-20 min-w-[190px] overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_16px_34px_rgba(15,23,42,0.14)]">
                      <button
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                          item.activo
                            ? "text-rose-700 hover:bg-rose-50"
                            : "text-emerald-700 hover:bg-emerald-50"
                        }`}
                        onClick={() => toggleUser(item)}
                      >
                        <Trash2 className="h-4 w-4" />
                        {item.activo ? "Desactivar" : "Activar"}
                      </button>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
                        onClick={() => {
                          setDeleteError("");
                          setDeleteTarget(item);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                        Eliminar
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
        {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}
      </section>

      <Modal open={open} title={editing ? "Editar usuario" : "Nuevo usuario"} onClose={() => { setEditing(null); setForm({ ...emptyUser }); setOpen(false); }} width="max-w-2xl">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Usuario">
            <Input
              value={usernamePreview}
              readOnly
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500 transition focus:border-brand-500 focus:bg-white"
            />
          </Field>
          <Field label="Nombre completo">
            <Input
              value={form.nombre_completo}
              placeholder="Ejemplo: Juan Perez Gomez"
              onChange={(event) => setForm((prev) => ({ ...prev, nombre_completo: event.target.value }))}
            />
          </Field>
          <Field label={editing ? "Nueva contrasena" : "Contrasena"}>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={form.password}
                minLength={12}
                autoComplete={editing ? "new-password" : "off"}
                placeholder={editing ? "Dejar vacio para conservar la actual" : "Ingresa una contrasena segura"}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-slate-800 transition focus:border-brand-500 focus:bg-white"
                onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              />
              <button
                type="button"
                aria-label={showPassword ? "Ocultar contrasena" : "Mostrar contrasena"}
                title={showPassword ? "Ocultar contrasena" : "Mostrar contrasena"}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 transition hover:text-blue-600"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <Field label="Rol">
            <Select value={form.rol} onChange={(event) => setForm((prev) => ({ ...prev, rol: event.target.value }))}>
              <option value="ADMIN">ADMIN</option>
              <option value="ASISTENTE">ASISTENTE</option>
            </Select>
          </Field>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Usuario automatico: <span className="font-semibold text-slate-700">juan.perez</span>
        </p>
        <p className="mt-2 text-xs text-slate-500">{PASSWORD_REQUIREMENTS_TEXT}</p>
        {editing ? (
          <p className="mt-2 text-xs text-slate-500">
            La contrasena actual se mantiene protegida. Si asignas una nueva, el usuario tendra que cambiarla al iniciar sesion.
          </p>
        ) : null}
        {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}
        <div className="mt-6 flex gap-3">
          <Button type="button" onClick={submitForm}>
            Guardar
          </Button>
          <Button type="button" variant="secondary" onClick={() => { setEditing(null); setForm({ ...emptyUser }); setShowPassword(false); setOpen(false); }}>
            Cancelar
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Eliminar usuario"
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError("");
        }}
        width="max-w-lg"
      >
        <div className="rounded-2xl border border-rose-100 bg-[linear-gradient(135deg,#fff8f8_0%,#fff1f2_100%)] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_26px_rgba(244,63,94,0.08)]">
          <p className="text-[15px] font-medium leading-7 text-slate-600">
            Se eliminara el usuario <span className="font-semibold text-brand-900">{deleteTarget?.nombre_completo || "-"}</span>.
          </p>
        </div>
        {deleteError ? <p className="mt-4 text-sm font-medium text-rose-700">{deleteError}</p> : null}
        <div className="mt-6 flex gap-3">
          <Button type="button" variant="danger" onClick={() => deleteTarget && deleteUser(deleteTarget)}>
            Eliminar
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setDeleteTarget(null);
              setDeleteError("");
            }}
          >
            Cancelar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
