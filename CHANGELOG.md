# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). El proyecto sigue [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Cuarta ronda
- CLI de demostración: `--title "Mi PR" fichero.diff` tomaba el título como nombre de fichero; ahora el orden de los
  argumentos no importa, `--title=...` también vale y una opción desconocida, un `--title` sin valor o un fichero que
  no existe dan un error claro con código `2`. El CLI se puede probar sin lanzar un proceso (`runCli` devuelve el código).
- Tests nuevos: CLI, invariantes de la ronda de revisión (no se puede borrar un hallazgo previo, subir su severidad ni
  colar un hallazgo tardío crítico) y detectores del arquitecto de clases "dios" y cadenas de comprobaciones de tipo.

### Tercera ronda
- `npm audit` sin avisos: `overrides` llevan `glob` y `minimatch` (usados sólo por Jest y la cobertura) a versiones
  corregidas; desaparecen los 18 avisos moderados de herramientas de desarrollo.
- La imagen de Ollama ya no usa `latest`: versión fija `0.40.22`, configurable con `OLLAMA_IMAGE_TAG`.
- Dependabot vigila también las imágenes de `docker-compose.yml` y `ecosystem/docker-compose.yml`.
- El gatekeeper valida su configuración al arrancar, como ya hacía el orquestador: un número mal escrito o fuera de
  rango (`DEBATE_TIMEOUT_S`, `POLL_WAIT_MS`, `HTTP_TIMEOUT_S`, `GATEKEEPER_MAX_BODY_BYTES`) o un
  `GATEKEEPER_MERGE_METHOD` distinto de `merge`, `squash` o `rebase` detiene el arranque con un mensaje claro.

### Cambiado
- Versión mínima de Node.js: 22 (`engines` en `package.json`). Node 20 dejó de recibir actualizaciones en abril de 2026;
  la CI prueba Node 22 y 24 y la imagen Docker ya usaba Node 22.

### Segunda ronda
- `GET /ready`: comprobación de disponibilidad que hace `PING` a Redis y `SELECT 1` a PostgreSQL (2 s máximo cada una)
  y responde `503` si alguna falla; `docker compose` la usa como healthcheck del orquestador.
- Gatekeeper: límite de tamaño del cuerpo de los webhooks (`GATEKEEPER_MAX_BODY_BYTES`, 25 MiB por defecto) con `413`,
  comprobado antes de leer el cuerpo entero.
- `docker compose`: orquestador y gatekeeper con `no-new-privileges` y sin capacidades de Linux (`cap_drop: ALL`).
- CI: matriz Node 22/24 y Python 3.11/3.12/3.13, análisis CodeQL semanal y en cada PR (JavaScript/TypeScript y Python),
  acciones actualizadas a versiones que ya no usan Node 20 y `setuptools` al día antes de `pip-audit`.
- `.editorconfig` y `.nvmrc`.
- Los tests de carga ya no generan avisos `MaxListenersExceededWarning`.

### Seguridad
- Dependencias actualizadas: se eliminan los avisos crítico (`cross-spawn`) y altos (`multer`, `body-parser`,
  `@nestjs/platform-express`) de `npm audit`; NestJS pasa a 11.2.12.
- En producción el orquestador no arranca sin `ORCHESTRATOR_API_KEY` (antes la API quedaba abierta) salvo
  `ALLOW_UNAUTHENTICATED_API=true`; `BUS_SECRET` debe tener ≥ 16 caracteres y un valor vacío ya no se acepta como secreto.
- Cabeceras de seguridad HTTP en el orquestador y sin `X-Powered-By`.

### Corregido
- Los temporizadores de espera (`waitMs` y el drenaje al apagar) se cancelan al terminar el debate: el proceso ya no
  queda vivo hasta 30 s tras el apagado y Jest termina limpio.
- El gatekeeper responde `400` (no `500`) ante webhooks firmados pero incompletos o que no son un objeto JSON.
- La configuración valida enteros y rangos (`PORT`, `MAX_ROUNDS`, `MAX_CONCURRENT_DEBATES`, `AGENT_TIMEOUT_MS`,
  `STREAM_TTL_SECONDS`, `MONTHLY_BUDGET_USD`) en lugar de aceptar decimales o valores fuera de rango.
- El orquestador usa el puerto validado por la configuración.
- Un test de `rag_consensus` que tragaba la excepción ahora la exige con `pytest.raises`.

### Añadido
- ESLint (typescript-eslint) y ruff, con `npm run lint` y `npm run check`.
- `mypy --strict` en el gatekeeper.
- Cobertura con umbral en Jest (`npm run test:coverage`).
- CI con permisos mínimos, cancelación de ejecuciones obsoletas, timeouts, lint, cobertura, `npm audit` y `pip-audit`.
- Dependabot para npm, pip, Docker y GitHub Actions.
- `LICENSE` (MIT, ya declarada en `package.json`), `SECURITY.md`, `CONTRIBUTING.md` y este `CHANGELOG.md`.
- Rangos de versión acotados en `gatekeeper/requirements*.txt`.
