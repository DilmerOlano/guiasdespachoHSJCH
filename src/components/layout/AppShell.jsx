import { ChevronDown, LayoutDashboard, FileText, PlusSquare, MapPinned, Building2, Users, BarChart3, LogOut, ScrollText, Settings } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import logoHsjch from "../../asset/LOGO_HSJCH.png";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/nueva-guia", label: "Nueva guia", icon: PlusSquare },
  { to: "/listado", label: "Listado", icon: FileText },
  { to: "/origenes", label: "Origenes", icon: MapPinned },
  { to: "/destinos", label: "Destinos", icon: Building2 },
  { to: "/usuarios", label: "Usuarios", icon: Users, roles: ["ADMIN"] },
  { to: "/reportes", label: "Reportes", icon: BarChart3 },
  { to: "/auditoria", label: "Historial", icon: ScrollText, roles: ["ADMIN"] },
  { to: "/configuracion", label: "Configuracion", icon: Settings, roles: ["ADMIN"] }
];

export function AppShell() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const availableLinks = links.filter((link) => !link.roles || link.roles.includes(user?.rol));
  const displayName = user?.username || "usuario";
  const initials = String(user?.username || "US").slice(0, 2).toUpperCase();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="h-screen overflow-hidden bg-slate-100 text-slate-800">
      <div className="grid h-screen grid-cols-[250px_minmax(0,1fr)]">
        <aside className="flex h-screen flex-col border-r border-white/10 bg-[radial-gradient(circle_at_50%_0%,rgba(37,99,235,0.22),transparent_34%),linear-gradient(180deg,#071d32_0%,#06192b_54%,#04111f_100%)] px-5 py-5 text-white shadow-[12px_0_36px_rgba(10,31,51,0.18)]">
          <div className="min-h-0 flex-1">
            <div className="mb-7 grid place-items-center gap-2 pt-1">
              <img src={logoHsjch} alt="Hospital San Jose de Chincha" className="h-20 w-20 object-contain drop-shadow-[0_0_22px_rgba(56,189,248,0.3)]" />
              <p className="text-center text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-sky-200/80">Hospital San Jose</p>
            </div>

            <nav className="space-y-2">
              {availableLinks.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition duration-200 ${
                      isActive
                        ? "bg-blue-600 text-white shadow-[0_10px_24px_rgba(37,99,235,0.28)]"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  <Icon size={17} className="shrink-0" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 text-sm font-semibold text-slate-100 transition hover:border-sky-300/40 hover:bg-blue-500/25 hover:shadow-[0_0_20px_rgba(56,189,248,0.14)]"
            >
              <LogOut size={16} />
              Cerrar sesion
            </button>
          </div>
        </aside>

        <main className="h-screen overflow-y-auto bg-[radial-gradient(circle_at_82%_0%,rgba(59,130,246,0.08),transparent_28%),linear-gradient(180deg,#f8fbff_0%,#eef3f8_100%)] px-5 py-4">
          <div className="mb-4 flex justify-end">
            <div className="flex max-w-[220px] items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-[0_6px_18px_rgba(15,23,42,0.05)] transition hover:border-blue-100 hover:shadow-[0_10px_24px_rgba(37,99,235,0.07)]">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0E1F3A] text-xs font-bold text-white shadow-[0_0_0_3px_rgba(37,99,235,0.05)]">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-slate-800">{displayName}</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </div>
          </div>
          <div className="mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
