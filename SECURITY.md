# Política de seguridad

## Reportar una vulnerabilidad

No abras un issue público. Usa **GitHub → Security → Report a vulnerability** (aviso privado) en este repositorio.
Incluye la versión o commit, los pasos para reproducirla y el impacto que observas. Respondemos en cuanto sea posible
y coordinamos la publicación del arreglo contigo.

## Modelo de seguridad (resumen)

- **Webhooks**: GitHub se verifica con HMAC-SHA256 (`X-Hub-Signature-256`) y GitLab con token (`X-Gitlab-Token`), ambos en
  tiempo constante. Sin secreto configurado el endpoint responde `503` (falla cerrado). Un payload firmado pero incompleto
  responde `400`, nunca `500`.
- **API del orquestador**: `x-api-key` o `Authorization: Bearer`, comparada en tiempo constante. En producción
  (`NODE_ENV=production`) el proceso **no arranca** sin `ORCHESTRATOR_API_KEY`, salvo `ALLOW_UNAUTHENTICATED_API=true`
  explícito para redes ya aisladas.
- **Bus de agentes**: cada respuesta va firmada con una clave HMAC por agente derivada de `BUS_SECRET`; las firmas inválidas
  se descartan. En producción `BUS_SECRET` es obligatorio y debe tener al menos 16 caracteres.
- **Minutas**: los secretos detectados en los diffs se enmascaran antes de guardarse o publicarse.
- **Cabeceras HTTP**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, sin
  `X-Powered-By`. El dashboard lleva su propia CSP.
- **Dependencias**: el CI falla con avisos altos o críticos (`npm audit`, `pip-audit`) y Dependabot propone actualizaciones.

## Buenas prácticas de despliegue

- Genera secretos largos y aleatorios (`openssl rand -hex 32`) y guárdalos fuera del repositorio (`.env` está ignorado).
- Usa un token de GitHub con el mínimo de permisos (`pull_requests:write`, `statuses:write`, `contents:read`).
- Mantén `GATEKEEPER_AUTO_MERGE=false` hasta haber validado el comportamiento en tus repositorios.
- No expongas Redis ni PostgreSQL fuera de la red interna de Compose.
