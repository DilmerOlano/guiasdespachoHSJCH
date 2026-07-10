import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

export function ProtectedRoute({ children, roles = [], allowPasswordChange = false }) {
  const { user, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-brand-900 text-white">
        <div className="rounded-2xl border border-sky-300/20 bg-white/10 px-6 py-4 text-sm shadow-2xl">
          Cargando sistema...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles.length > 0 && !roles.includes(user.rol)) {
    return <Navigate to={user.rol === "ASISTENTE" ? "/nueva-guia" : "/dashboard"} replace />;
  }

  return children || <Outlet />;
}
