import { render, screen } from "@testing-library/react";
import { AuthProvider, useAuth, usuarioDesdeToken } from "./AuthContext";

// Arma un JWT con el payload indicado. La firma no importa: el frontend solo lee el
// payload, y quien verifica la firma es el backend.
function crearToken(payload: object): string {
  const base64url = (obj: object) =>
    btoa(JSON.stringify(obj)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${base64url({ alg: "HS256", typ: "JWT" })}.${base64url(payload)}.firma`;
}

const enUnaHora = Math.floor(Date.now() / 1000) + 3600;
const haceUnaHora = Math.floor(Date.now() / 1000) - 3600;

function MostrarUsuario() {
  const { user } = useAuth();
  return <p>{user ? `${user.nombre} - ${user.type} - ${user.idPersona}` : "sin sesión"}</p>;
}

describe("usuarioDesdeToken", () => {
  test("obtiene el usuario del payload del token", () => {
    const token = crearToken({ id: 7, type: "cliente", nombre: "Ana", exp: enUnaHora });

    expect(usuarioDesdeToken(token)).toEqual({ token, type: "cliente", nombre: "Ana", idPersona: 7 });
  });

  test("devuelve null si el token venció", () => {
    const token = crearToken({ id: 7, type: "cliente", nombre: "Ana", exp: haceUnaHora });

    expect(usuarioDesdeToken(token)).toBeNull();
  });

  test("devuelve null si el token no es válido", () => {
    expect(usuarioDesdeToken("no-es-un-jwt")).toBeNull();
    expect(usuarioDesdeToken(null)).toBeNull();
  });
});

describe("AuthProvider", () => {
  beforeEach(() => localStorage.clear());

  test("toma el rol del token aunque se modifique localStorage", () => {
    localStorage.setItem("token", crearToken({ id: 7, type: "cliente", nombre: "Ana", exp: enUnaHora }));
    localStorage.setItem("type", "peluquero"); // intento de escalar el rol desde DevTools

    render(
      <AuthProvider>
        <MostrarUsuario />
      </AuthProvider>,
    );

    expect(screen.getByText("Ana - cliente - 7")).toBeInTheDocument();
  });

  test("con el token vencido arranca sin sesión y lo borra", () => {
    localStorage.setItem("token", crearToken({ id: 7, type: "cliente", nombre: "Ana", exp: haceUnaHora }));

    render(
      <AuthProvider>
        <MostrarUsuario />
      </AuthProvider>,
    );

    expect(screen.getByText("sin sesión")).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });
});
