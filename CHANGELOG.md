# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). El proyecto sigue [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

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
