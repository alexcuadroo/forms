# Arquitectura

El proyecto mantiene un solo paquete y dos aplicaciones: React en el navegador
y Express en el servidor. `shared/` contiene el dominio puro que ambas usan.

```text
src/                         Frontend
  main.tsx                   Monta React, aplica el nombre y carga los estilos
  config.ts                  Nombre visible del producto
  App.tsx                    Selecciona panel, acceso denegado o formulario público
  api/client.ts              Transporte HTTP y cargas binarias
  lib/                       Login central, rutas y navegación
  features/auth/             Acceso denegado
  models/forms.ts            Tipos del cliente
  components/                Componentes compartidos
  hooks/                     Recursos, operaciones, diálogos y avisos de cierre
  features/
    dashboard/               Biblioteca, acciones y filas
    editor/                  Edición, diseño, medios y condiciones
    runner/                  Vista pública, navegación y envío
    results/                 Resultados, adjuntos y exportación CSV
  styles/                    Estilos por responsabilidad
  utils/                     Utilidades pequeñas
server/                      API
  index.ts                   Migraciones, limpieza periódica y escucha
  config.ts                  Origen público y configuración de auth-v2
  auth.ts                    Cliente del SDK, headers y logout central
  app.ts                     Compone Express sin iniciar procesos
  routes/                    Métodos, URL y middleware de cada ruta
  controllers/               Traduce HTTP a llamadas y respuestas
  middleware/                Autenticación, origen, límites y errores
  services/                  Casos de uso y límites transaccionales
  repositories/              Consultas y persistencia de datos
  models/                    Entidades del servidor
  database/                  Pool, transacciones, locks y migración
  storage/                   Configuración de archivos y formatos
shared/forms.ts              Tipos, validación y reglas de formularios
shared/api.ts                Contratos JSON entre la API y el cliente
shared/plans.ts              Límites de cada plan
shared/files.ts              Formatos de archivo por categoría
tests/                       Dominio y regresiones HTTP
docker/                      Preparación de PostgreSQL
```

## Flujo de una petición

`ruta → middleware → controlador → servicio → repositorio → PostgreSQL`.
Los controladores manejan parámetros, estados HTTP y respuestas. Los servicios
reciben valores y contratos explícitos, sin `Request` ni `Response` de Express.
Los repositorios encapsulan SQL; las transacciones se coordinan en los servicios
para conservar bloqueos, revisión de cambios, cuotas e idempotencia.

En React se usa la separación natural del framework: componentes para la vista,
hooks para estado y acciones, y un cliente HTTP independiente. Los tipos no
ejecutan peticiones. Cada funcionalidad conserva sus componentes y utilidades
cerca del código que los usa; los elementos compartidos viven fuera de ella.

## Criterios para ampliar

- Agregar una operación de API en su ruta, controlador, servicio y repositorio
  correspondientes; no agregar lógica de negocio en `app.ts`.
- Extraer un componente o hook cuando aparece otra responsabilidad. El tamaño
  sirve como señal: revisar los archivos que se acerquen a 250–300 líneas.
- Mantener `shared/` libre de React, Express, red y base de datos.
- Importar módulos concretos para que las dependencias sean visibles.
- Conservar los estilos ordenados desde `src/styles/index.css`: el orden mantiene
  la cascada existente.
- Agregar los cambios de esquema al final de la lista de `database/migrate.ts`;
  las migraciones desplegadas no se editan.
- Las migraciones y tareas periódicas pertenecen a `server/index.ts`. Importar
  `createApp()` en una prueba no abre puertos ni modifica una base de datos.

## Estado y efectos en el cliente

Los valores calculables se derivan al renderizar: preguntas visibles, filtros,
cambios sin guardar y progreso. Las acciones viven en el hook de su
funcionalidad y se disparan desde eventos.

- **Navegación:** la URL es la única fuente de la pantalla abierta.
  `lib/route.ts` la interpreta y `lib/navigation.ts` la expone con `useRoute` y
  `navigate`. `useNavigationBlocker` detiene «atrás» con cambios sin guardar.
- **Recursos:** `useResource` guarda los datos por ruta. Al recargar conserva los
  anteriores hasta recibir los nuevos; una ruta nunca muestra datos de otra. Con
  `cache` sobreviven al desmontaje: lo usan las bibliotecas, nunca el editor,
  que necesita la revisión vigente.
- **Operaciones:** `useOperation` permite una a la vez y bloquea el doble clic
  antes del siguiente render.
- **Recorrido:** `runnerState.ts` es un reducer puro con una sola fase activa
  (portada, pregunta, revisión, cierre o final). `useRunner` lo conecta con la
  API y el control de salidas; cada fase tiene su componente en `views/`.
- **Avance sin enviar:** `attempt.ts` guarda en `sessionStorage` las respuestas,
  el paso, el identificador de envío y las salidas registradas. Resiste una
  recarga y se borra al enviar o al cerrar la pestaña.
- **Salidas de la ficha:** a la tercera, `abandon` cierra la ficha y guarda las
  respuestas válidas hasta ese momento, marcadas como `abandoned` para el docente.
- **Ejercicios:** cada tipo tiene su componente en `worksheets/exercises/`.
- **Edición:** `editQuestion.ts` mantiene la respuesta correcta y las condiciones
  cuando se corrige el texto de una opción.

Los efectos solo sincronizan con algo externo: peticiones, historial, avisos de
cierre, foco, diálogos nativos y eventos de la ventana. No se usan para copiar
props ni para recalcular estado. `pnpm lint` comprueba sus dependencias.

El panel, el editor, los resultados y el formulario público se cargan por
separado. `ErrorBoundary` evita la pantalla en blanco si falla un render.

## Movimiento y ciclo de vida

Las entradas de preguntas y la confirmación usan sólo opacidad y transformaciones,
activadas con `prefers-reduced-motion: no-preference`. No hay temporizadores de
animación ni lógica de negocio esperando eventos de animación. El contenido
queda visible aunque el navegador no reproduzca las animaciones.

En el servidor, la limpieza espera a que termine una ejecución antes de programar
la siguiente. SIGTERM y SIGINT dejan de aceptar conexiones, drenan las peticiones
y cierran el pool; hay un límite de diez segundos para el cierre.

## Alcance de la verificación

`pnpm build` comprueba TypeScript y compila el frontend. `pnpm test` ejecuta las
pruebas del dominio y las regresiones HTTP. Estas últimas sustituyen PostgreSQL
y auth central por dobles locales; recorren las capas reales de la API, pero no
reemplazan una prueba de integración con PostgreSQL y el servicio de auth real.

La reorganización conserva las URL públicas y privadas, el esquema de datos,
las variables de entorno y los comandos de desarrollo y despliegue. El punto
de entrada de producción es `server/index.ts`, también actualizado en Docker.
