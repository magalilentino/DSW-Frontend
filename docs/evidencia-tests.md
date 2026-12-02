# Evidencia de ejecución de los tests — Frontend

**Fecha de ejecución:** 01/12/2026
**Entorno:** Windows 11, Node.js 24.15.0, pnpm 10.10.0, Playwright con Chromium, backend y MySQL locales

## Resumen

| Tipo | Comando | Tests | Resultado |
|---|---|---|---|
| Unitarios | `pnpm test` | 12 | ✅ 12 pasan, 0 fallan |
| End-to-end | `pnpm e2e` | 1 | ✅ 1 pasa, 0 fallan |

## Qué prueba cada test

### Unitarios

Se ejecutan con Vitest y Testing Library, sin el backend: las llamadas a la API se reemplazan por
un mock.

**Componente de alta de servicio** (`CrearServicio.test.tsx`): renderiza el formulario aislado.

| Test | Qué verifica |
|---|---|
| muestra error si nombre o precio son inválidos | Al enviar el formulario vacío, se muestra el mensaje de que el nombre y el precio son obligatorios. |
| envía el formulario correctamente | Con nombre, precio y duración válidos, el formulario hace la llamada a la API. |

**Servicio de llamadas a la API** (`apiFetch.test.ts`):

| Test | Qué verifica |
|---|---|
| sin sesión no envía el header Authorization | Sin token guardado, no se manda `Authorization: Bearer null`. |
| con sesión envía el token en el header Authorization | Con sesión, cada pedido lleva `Authorization: Bearer <token>`. |
| ante un error conserva el status y el body de la respuesta | Un 409 llega a la pantalla con su status y sus datos (por ejemplo, los horarios en conflicto al bloquear la agenda). |
| si la sesión vence borra solo las claves de sesión y redirige al login | Ante un 401/403 se cierra la sesión sin borrar otros datos guardados en el navegador. |
| en endpoints públicos un 401 es un error normal y no cierra la sesión | En el login, una clave incorrecta muestra el error sin tratarse como sesión vencida. |

**Contexto de autenticación** (`AuthContext.test.tsx`):

| Test | Qué verifica |
|---|---|
| obtiene el usuario del payload del token | El rol, el id y el nombre se leen del token. |
| devuelve null si el token venció | Un token vencido no genera sesión. |
| devuelve null si el token no es válido | Un token mal formado o ausente no genera sesión. |
| toma el rol del token aunque se modifique localStorage | Editar el rol en el navegador no da acceso al panel de peluquero. |
| con el token vencido arranca sin sesión y lo borra | Al abrir la app con un token vencido, arranca sin sesión y lo elimina. |

### End-to-end

Abre la aplicación real en un navegador con Playwright, contra el backend y la base de datos.
Necesita el backend levantado y un usuario `peluquero` con email `email1@gmail.com` y contraseña
`12345`.

| Archivo | Test | Qué verifica |
|---|---|---|
| `crear-servicio.spec.ts` | permitir crear un nuevo servicio | Un peluquero inicia sesión, completa el formulario de alta de servicio (con un nombre distinto en cada ejecución), lo guarda, y el servicio aparece en el listado. |

## Salida de la ejecución

### Tests unitarios

```
$ pnpm exec vitest run --reporter=verbose

 RUN  v4.1.5

 ✓ src/shared/apiFetch.test.ts > apiFetch > sin sesión no envía el header Authorization 3ms
 ✓ src/shared/apiFetch.test.ts > apiFetch > con sesión envía el token en el header Authorization 0ms
 ✓ src/shared/apiFetch.test.ts > apiFetch > ante un error conserva el status y el body de la respuesta 1ms
 ✓ src/shared/apiFetch.test.ts > apiFetch > si la sesión vence borra solo las claves de sesión y redirige al login 1ms
 ✓ src/shared/apiFetch.test.ts > apiFetch > en endpoints públicos un 401 es un error normal y no cierra la sesión 0ms
 ✓ src/components/general/AuthContext.test.tsx > usuarioDesdeToken > obtiene el usuario del payload del token 2ms
 ✓ src/components/general/AuthContext.test.tsx > usuarioDesdeToken > devuelve null si el token venció 0ms
 ✓ src/components/general/AuthContext.test.tsx > usuarioDesdeToken > devuelve null si el token no es válido 0ms
 ✓ src/components/general/AuthContext.test.tsx > AuthProvider > toma el rol del token aunque se modifique localStorage 28ms
 ✓ src/components/general/AuthContext.test.tsx > AuthProvider > con el token vencido arranca sin sesión y lo borra 4ms
 ✓ src/components/Admin/servicio/CrearServicio.test.tsx > CrearServicio > muestra error si nombre o precio son inválidos 41ms
 ✓ src/components/Admin/servicio/CrearServicio.test.tsx > CrearServicio > envía el formulario correctamente 89ms

 Test Files  3 passed (3)
      Tests  12 passed (12)
   Duration  5.47s
```

### Test end-to-end

Con el backend levantado en `http://localhost:3000` (Playwright levanta el frontend con `pnpm dev`):

```
$ pnpm e2e --reporter=list

> front-peluqueria@0.0.0 e2e
> playwright test "--reporter=list"

Running 1 test using 1 worker

  ok 1 e2e\crear-servicio.spec.ts:3:1 › permitir crear un nuevo servicio (9.5s)

  1 passed (13.6s)
```
