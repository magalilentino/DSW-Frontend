import { vi } from "vitest";
import { apiFetch, ApiError } from "./apiFetch";

const fetchMock = vi.fn();
global.fetch = fetchMock as any;

// Arma una respuesta de fetch con el status y el body indicados.
function respuesta(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

// Headers enviados en la última llamada a fetch.
function headersEnviados(): Record<string, string> {
  return fetchMock.mock.calls.at(-1)![1].headers;
}

describe("apiFetch", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    localStorage.clear();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    Object.defineProperty(window, "location", { value: { href: "" }, writable: true });
  });

  test("sin sesión no envía el header Authorization", async () => {
    fetchMock.mockResolvedValue(respuesta(200, {}));

    await apiFetch("/servicio");

    expect(headersEnviados()).not.toHaveProperty("Authorization");
  });

  test("con sesión envía el token en el header Authorization", async () => {
    localStorage.setItem("token", "abc123");
    fetchMock.mockResolvedValue(respuesta(200, {}));

    await apiFetch("/servicio");

    expect(headersEnviados().Authorization).toBe("Bearer abc123");
  });

  test("ante un error conserva el status y el body de la respuesta", async () => {
    localStorage.setItem("token", "abc123");
    const body = { code: "CONFIRMACION_REQUERIDA", conflictos: ["10:00", "10:45"] };
    fetchMock.mockResolvedValue(respuesta(409, body));

    const error = await apiFetch("/bloque/bloqueodia", { method: "POST" }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.data.conflictos).toEqual(["10:00", "10:45"]);
  });

  test("si la sesión vence borra solo las claves de sesión y redirige al login", async () => {
    localStorage.setItem("token", "abc123");
    localStorage.setItem("preferencia", "modo-oscuro");
    fetchMock.mockResolvedValue(respuesta(401, { message: "Token inválido o expirado" }));

    await expect(apiFetch("/atencion/pendientes")).rejects.toBeInstanceOf(ApiError);

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("preferencia")).toBe("modo-oscuro");
    expect(window.location.href).toBe("/auth?mode=login");
  });

  test("en endpoints públicos un 401 es un error normal y no cierra la sesión", async () => {
    localStorage.setItem("token", "abc123");
    fetchMock.mockResolvedValue(respuesta(401, { message: "Credenciales inválidas" }));

    const error = await apiFetch("/persona/login", { method: "POST" }, { auth: false }).catch((e) => e);

    expect(error.message).toBe("Credenciales inválidas");
    expect(headersEnviados()).not.toHaveProperty("Authorization");
    expect(localStorage.getItem("token")).toBe("abc123");
    expect(window.location.href).toBe("");
  });
});
