# Autenticación con auth-v2

El panel privado no tiene login, registro, perfil ni pantalla de sesión expirada
propios. La identidad y las membresías viven en
[https://auth.edualex.uy](https://auth.edualex.uy) (auth-v2). Esta app solo
valida la cookie compartida y decide si el usuario tiene acceso.

La integración usa el SDK público [`@alexndh/auth`](https://www.npmjs.com/package/@alexndh/auth).
El formulario público (`/<slug>`) sigue funcionando sin autenticación.

## Variables

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_AUTH_URL` | Origen público del auth central. Se compila en el frontend para armar el login. |
| `AUTH_INTERNAL_URL` | URL del auth en la red privada. Tiene prioridad en el servidor; en local puede ser la URL pública. |
| `AUTH_APP_SLUG` | Slug de esta app en auth-v2. Por defecto, `forms`. |
| `AUTH_SERVICE_TOKEN` | Token de servicio de esta app. Solo existe en el servidor y nunca se envía al navegador. |
| `AUTH_TIMEOUT_MS` | Timeout de las llamadas al auth. Por defecto, `3000`. |
| `PUBLIC_ORIGIN` | Origen público de esta app. Se usa para validar escrituras y construir el `redirect` del login. |

`AUTH_SERVICE_TOKEN` se crea en `auth-v2/admin/apps` y se muestra una única vez.
No hace falta `userId`: auth-v2 lo deriva de la cookie `authv2.session_token`.

## Verificación en el servidor

`server/auth.ts` llama a `getAppAccessWithHeaders` con los headers de la
petición. `server/middleware/authenticate.ts` protege todo `/api/admin`:

```ts
const { access, setCookies } = await getAppAccessWithHeaders({
  appSlug: authApp,
  internalUrl: authInternalUrl,
  serviceToken: authServiceToken(),
  timeoutMs: authTimeoutMs,
  headers: requestHeaders(req),
});

for (const cookie of setCookies) res.append("Set-Cookie", cookie);

if (!access.authenticated)
  return res.status(401).json({ error: "Iniciá sesión.", login: loginUrl() });
if (!access.allowed)
  return res.status(403).json({
    error: "No tenés acceso a esta aplicación.",
    denied: true,
    reason: access.reason,
  });
```

Reglas:

- **401** (`authenticated: false`): el cliente redirige a
  `${NEXT_PUBLIC_AUTH_URL}/login?redirect=<pantalla actual>`, con la sección, el
  editor o los resultados abiertos. Si falla una escritura no redirige: avisa y
  ofrece iniciar sesión en otra pestaña, para no perder lo que se guardaba.
- **403** (`allowed: false`): el cliente navega a `/access-denied`. No se
  muestra el login porque el usuario ya tiene sesión, pero no membresía.
- **503**: si auth-v2 no responde, rechaza el token de servicio o devuelve una
  respuesta inválida, la app falla cerrada. Nunca deja pasar sin autorización.
  El log del servidor incluye la causa original.
- Los `Set-Cookie` de auth-v2 se reenvían al navegador para propagar
  renovaciones de sesión.

El acceso lo decide la membresía de auth-v2, no una lista local de roles. El
`plan` de la membresía define los límites de la cuenta, que están en
`shared/plans.ts`:

| Límite | `gratis` | `pro` | `plus` |
| --- | --- | --- | --- |
| Almacenamiento | 200 MB | 500 MB | 1 GB |
| Abiertos a la vez | 5 | 30 | Sin límite |
| En total | 20 | 200 | Sin límite |
| Grupos | 3 | 20 | Sin límite |

- «Abiertos» y «en total» suman formularios, tareas y fichas, incluidas las que
  se importan de DeCabeza.
- Sin plan, o con uno que la app no conoce, rigen los límites de `gratis`.
- La API los aplica al crear, importar, publicar por primera vez y reabrir, y
  responde **409** con el motivo.
- Si la cuenta baja de plan no se cierra ni se borra nada: lo abierto sigue
  recibiendo respuestas y se puede editar, pero no se puede sumar más hasta
  quedar debajo del límite. La cuota de almacenamiento sí frena las cargas
  nuevas, también las de estudiantes.
- La cuota de almacenamiento se actualiza cuando el docente entra al panel.

## Rutas de autenticación

| Ruta | Uso |
| --- | --- |
| `GET /api/session` | Devuelve `{ authenticated, user }` para la sesión actual. |
| `GET /api/access` | Devuelve la decisión completa de auth-v2 para esta app. |
| `POST /api/logout` | Reenvía la cookie al auth central y propaga el `Set-Cookie` de borrado. |

No hay formularios de login en el cliente. `src/lib/auth.ts` concentra la URL
del auth, el redirect al login y el logout:

```ts
window.location.href = `${authUrl}/login?redirect=${encodeURIComponent(location.href)}`;
```

## Alta de la app

El alta se hace en `auth-v2/admin`:

1. Crear la app con el slug `forms`.
2. Agregar el dominio a `BETTER_AUTH_TRUSTED_ORIGINS` (por ejemplo,
   `forms.edualex.uy`).
3. Usar `COOKIE_DOMAIN=.edualex.uy` para compartir la cookie entre subdominios.
4. Asignar membresías a los usuarios. Sin membresía, el usuario ve
   `/access-denied`.

## Pruebas locales

`tests/api.test.ts` sustituye auth-v2 por un doble local y define un
`AUTH_SERVICE_TOKEN` de prueba, por lo que `pnpm test` no necesita un auth real.
Para probar el panel en desarrollo necesitás una sesión válida de auth-v2 y el
token de servicio de la app. La cookie de `.edualex.uy` no viaja a `localhost`:
usá un subdominio de desarrollo dentro de ese dominio o una instancia local de
auth-v2 con cookies compatibles.
