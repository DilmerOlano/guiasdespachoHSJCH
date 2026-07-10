import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockGetDesktopApi = vi.fn();

vi.mock("../lib/desktopApi", () => ({
  getDesktopApi: mockGetDesktopApi
}));

const { useAuthStore } = await import("./authStore");

function createApiMock(overrides = {}) {
  return {
    auth: {
      checkSession: vi.fn(),
      login: vi.fn(),
      changePassword: vi.fn(),
      logout: vi.fn(),
      ...overrides
    }
  };
}

describe("useAuthStore", () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, loading: true, error: null });
    mockGetDesktopApi.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("hidrata la sesion y actualiza el usuario", async () => {
    const api = createApiMock({
      checkSession: vi.fn().mockResolvedValue({
        user: { id: 7, username: "mrojas", rol: "admin" }
      })
    });
    mockGetDesktopApi.mockReturnValue(api);

    await useAuthStore.getState().hydrateSession();

    expect(api.auth.checkSession).toHaveBeenCalledOnce();
    expect(useAuthStore.getState()).toMatchObject({
      user: { id: 7, username: "mrojas", rol: "admin" },
      loading: false,
      error: null
    });
  });

  it("guarda el error cuando falla la hidratacion", async () => {
    const api = createApiMock({
      checkSession: vi.fn().mockRejectedValue(new Error("Fallo de sesion"))
    });
    mockGetDesktopApi.mockReturnValue(api);

    await useAuthStore.getState().hydrateSession();

    expect(useAuthStore.getState()).toMatchObject({
      user: null,
      loading: false,
      error: "Fallo de sesion"
    });
  });

  it("actualiza el usuario despues del login", async () => {
    const api = createApiMock({
      login: vi.fn().mockResolvedValue({
        ok: true,
        user: { id: 2, username: "operador", rol: "user" }
      })
    });
    mockGetDesktopApi.mockReturnValue(api);

    const response = await useAuthStore.getState().login({
      username: "operador",
      password: "Segura!2026"
    });

    expect(response.ok).toBe(true);
    expect(api.auth.login).toHaveBeenCalledWith({
      username: "operador",
      password: "Segura!2026"
    });
    expect(useAuthStore.getState()).toMatchObject({
      user: { id: 2, username: "operador", rol: "user" },
      error: null
    });
  });

  it("limpia el usuario al cerrar sesion", async () => {
    const api = createApiMock({
      logout: vi.fn().mockResolvedValue({ ok: true })
    });
    mockGetDesktopApi.mockReturnValue(api);
    useAuthStore.setState({
      user: { id: 3, username: "auditor", rol: "admin" },
      loading: false,
      error: "previo"
    });

    await useAuthStore.getState().logout();

    expect(api.auth.logout).toHaveBeenCalledOnce();
    expect(useAuthStore.getState()).toMatchObject({
      user: null,
      error: null
    });
  });

  it("actualiza el usuario cuando cambia la contrasena", async () => {
    const api = createApiMock({
      changePassword: vi.fn().mockResolvedValue({
        ok: true,
        user: { id: 5, username: "jefe", must_change_password: false }
      })
    });
    mockGetDesktopApi.mockReturnValue(api);

    await useAuthStore.getState().changePassword({
      currentPassword: "Actual!2025",
      newPassword: "NuevaSegura!2026"
    });

    expect(api.auth.changePassword).toHaveBeenCalledWith({
      currentPassword: "Actual!2025",
      newPassword: "NuevaSegura!2026"
    });
    expect(useAuthStore.getState()).toMatchObject({
      user: { id: 5, username: "jefe", must_change_password: false },
      error: null
    });
  });
});
