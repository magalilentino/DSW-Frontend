// Manejo del token de sesión en localStorage.
// Solo se guarda el token: los datos del usuario (rol, id, nombre) se leen de su payload.

const TOKEN_KEY = "token";

// Claves que usaban versiones anteriores de la app; se borran al cerrar sesión.
const CLAVES_ANTERIORES = ["type", "nombre", "idPersona"];

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

// Borra solo las claves de la sesión, sin tocar otros datos guardados en localStorage.
export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  CLAVES_ANTERIORES.forEach((clave) => localStorage.removeItem(clave));
}
