import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { AppErrorBoundary } from "./components/layout/AppErrorBoundary";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { useAuthStore } from "./store/authStore";
import { DashboardPage } from "./pages/Dashboard";
import { DestinosPage } from "./pages/Destinos";
import { ListadoPage } from "./pages/Listado";
import { LoginPage } from "./pages/Login";
import { NuevaGuiaPage } from "./pages/NuevaGuia";
import { OrigenesPage } from "./pages/Origenes";
import { ReportesPage } from "./pages/Reportes";
import { UsuariosPage } from "./pages/Usuarios";
import { AuditoriaPage } from "./pages/Auditoria";
import { ConfiguracionPage } from "./pages/Configuracion";

function RoleHomeRedirect() {
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  const hydrateSession = useAuthStore((state) => state.hydrateSession);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  return (
    <AppErrorBoundary>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cambiar-clave" element={<Navigate to="/dashboard" replace />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<RoleHomeRedirect />} />
          <Route
            path="dashboard"
            element={<DashboardPage />}
          />
          <Route path="nueva-guia" element={<NuevaGuiaPage />} />
          <Route path="listado" element={<ListadoPage />} />
          <Route
            path="origenes"
            element={<OrigenesPage />}
          />
          <Route
            path="destinos"
            element={<DestinosPage />}
          />
          <Route
            path="usuarios"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <UsuariosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="reportes"
            element={<ReportesPage />}
          />
          <Route
            path="auditoria"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <AuditoriaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="configuracion"
            element={
              <ProtectedRoute roles={["ADMIN"]}>
                <ConfiguracionPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppErrorBoundary>
  );
}
