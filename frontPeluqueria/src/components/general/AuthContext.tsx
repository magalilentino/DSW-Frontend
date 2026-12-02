import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import { apiFetch } from "../../shared/apiFetch";
import { clearSession, getToken, saveToken } from "../../shared/session";
import type { Persona, TipoPersona } from "../../types/models";

// Usuario de la sesión. Se obtiene siempre del payload del token: el rol y el id no se
// guardan por separado, así que no se pueden alterar editando localStorage.
export interface AuthData {
  token: string;
  type: TipoPersona;
  nombre: string;
  idPersona: number;
}

// Datos que el backend firma dentro del JWT.
interface TokenPayload {
  id: number;
  type: TipoPersona;
  nombre: string;
  exp: number; // vencimiento, en segundos
}

export type DatosRegistro = Omit<Persona, "idPersona" | "type"> & { clave: string };

interface AuthContextType {
  user: AuthData | null;
  login: (email: string, clave: string) => Promise<AuthData>;
  register: (datos: DatosRegistro) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Devuelve el usuario contenido en el token, o null si el token es inválido o venció.
export function usuarioDesdeToken(token: string | null): AuthData | null {
  if (!token) return null;
  try {
    const payload = jwtDecode<TokenPayload>(token);
    if (payload.exp < Date.now() / 1000) return null;
    return {
      token,
      type: payload.type,
      nombre: payload.nombre,
      idPersona: payload.id,
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Se inicializa de forma síncrona, antes de que se evalúen las rutas protegidas.
  const [user, setUser] = useState<AuthData | null>(() => {
    const usuario = usuarioDesdeToken(getToken());
    if (!usuario) clearSession();
    return usuario;
  });

  const login = async (email: string, clave: string) => {
    const data = await apiFetch(
      "/persona/login",
      { method: "POST", body: JSON.stringify({ email, clave }) },
      { auth: false },
    );

    const usuario = usuarioDesdeToken(data.token);
    if (!usuario) throw new Error("El servidor devolvió un token inválido.");

    saveToken(data.token);
    setUser(usuario);
    return usuario;
  };

  const register = async (datos: DatosRegistro) => {
    await apiFetch(
      "/persona/register",
      { method: "POST", body: JSON.stringify(datos) },
      { auth: false },
    );
  };

  const logout = () => {
    clearSession();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("Ocurrió un error al usar AuthContext");
  }
  return context;
}
