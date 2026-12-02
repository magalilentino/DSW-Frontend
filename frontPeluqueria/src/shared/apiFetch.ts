import { API_URL } from "./config";
import { clearSession, getToken } from "./session";

// Error de una respuesta no exitosa de la API. Conserva el status y el body completo,
// para que cada pantalla pueda manejar casos particulares (por ejemplo un 409 con datos).
export class ApiError extends Error {
  readonly status: number;
  readonly data: any;

  constructor(status: number, data: any) {
    super(data?.mensaje || data?.message || data?.error || "Error en la petición");
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

interface ApiFetchConfig {
  // false para endpoints públicos (login, registro): no se envía el token y un 401
  // no se interpreta como sesión vencida.
  auth?: boolean;
}

export const apiFetch = async (
  url: string,
  options: RequestInit = {},
  { auth = true }: ApiFetchConfig = {},
) => {
  const token = auth ? getToken() : null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${API_URL}${url}`, {
    ...options,
    headers,
  });

  if (token && (res.status === 401 || res.status === 403)) {
    clearSession();
    alert("Tu sesión ha expirado o no tienes permisos. Por favor, vuelve a iniciar sesión.");
    window.location.href = "/auth?mode=login";
    throw new ApiError(res.status, { message: "Sesión expirada" });
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new ApiError(res.status, errorData);
  }

  return res.json();
};
