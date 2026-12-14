"""Configuración del gatekeeper a partir de variables de entorno."""
from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass, field


def _bool(v: str | None, default: bool) -> bool:
    if v is None or v == "":
        return default
    return v.strip().lower() in {"1", "true", "yes", "on"}


def _csv(v: str | None) -> tuple[str, ...]:
    return tuple(x.strip().lower() for x in (v or "").split(",") if x.strip())


MERGE_METHODS = ("merge", "squash", "rebase")


def _num(env: Mapping[str, str], name: str, default: float, *, integer: bool = False, minimum: float = 0.0) -> float:
    """Lee un número de ``env``; si no es válido o es menor que ``minimum`` detiene el arranque con un mensaje claro."""
    raw = env.get(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        value = int(raw) if integer else float(raw)
    except ValueError:
        kind = "un entero" if integer else "un número"
        raise ValueError(f"{name} debe ser {kind} (recibido {raw!r})") from None
    if not math.isfinite(value) or value < minimum:  # NaN, infinito o fuera de rango
        raise ValueError(f"{name} debe ser >= {minimum:g} (recibido {raw!r})")
    return value


@dataclass(frozen=True)
class Settings:
    orchestrator_url: str = "http://localhost:3000"
    orchestrator_api_key: str | None = None
    #: URL pública del orquestador para enlazar la minuta desde el estado del commit (opcional).
    orchestrator_public_url: str | None = None

    github_token: str | None = None
    github_webhook_secret: str | None = None
    github_api_url: str = "https://api.github.com"

    gitlab_token: str | None = None
    gitlab_webhook_token: str | None = None
    gitlab_api_url: str = "https://gitlab.com/api/v4"

    status_context: str = "multiagent-consensus"
    #: Fusiona automáticamente cuando el veredicto es APPROVED.
    auto_merge: bool = False
    merge_method: str = "squash"
    #: Publica una revisión "request changes" en GitHub cuando el veredicto es REJECTED.
    request_changes: bool = False
    #: Usuarios autorizados a resolver escalados (minúsculas). Vacío = cualquiera con permiso de escritura.
    senior_reviewers: tuple[str, ...] = field(default_factory=tuple)
    #: Tiempo máximo esperando el debate (s).
    debate_timeout_s: float = 900.0
    poll_wait_ms: int = 25_000
    http_timeout_s: float = 60.0
    #: Tamaño máximo aceptado del cuerpo de un webhook (bytes). GitHub limita sus payloads a 25 MB.
    max_body_bytes: int = 25 * 1024 * 1024

    @staticmethod
    def from_env(env: Mapping[str, str]) -> Settings:
        g = env.get
        merge_method = (g("GATEKEEPER_MERGE_METHOD") or "squash").strip().lower()
        if merge_method not in MERGE_METHODS:
            raise ValueError(f"GATEKEEPER_MERGE_METHOD debe ser uno de {', '.join(MERGE_METHODS)} (recibido {merge_method!r})")
        return Settings(
            orchestrator_url=(g("ORCHESTRATOR_URL") or "http://localhost:3000").rstrip("/"),
            orchestrator_api_key=g("ORCHESTRATOR_API_KEY") or None,
            orchestrator_public_url=(g("ORCHESTRATOR_PUBLIC_URL") or None),
            github_token=g("GITHUB_TOKEN") or None,
            github_webhook_secret=g("GITHUB_WEBHOOK_SECRET") or None,
            github_api_url=(g("GITHUB_API_URL") or "https://api.github.com").rstrip("/"),
            gitlab_token=g("GITLAB_TOKEN") or None,
            gitlab_webhook_token=g("GITLAB_WEBHOOK_TOKEN") or None,
            gitlab_api_url=(g("GITLAB_API_URL") or "https://gitlab.com/api/v4").rstrip("/"),
            status_context=g("STATUS_CONTEXT") or "multiagent-consensus",
            auto_merge=_bool(g("GATEKEEPER_AUTO_MERGE"), False),
            merge_method=merge_method,
            request_changes=_bool(g("GATEKEEPER_REQUEST_CHANGES"), False),
            senior_reviewers=_csv(g("GATEKEEPER_SENIOR_REVIEWERS")),
            debate_timeout_s=_num(env, "DEBATE_TIMEOUT_S", 900.0, minimum=1),
            poll_wait_ms=int(_num(env, "POLL_WAIT_MS", 25_000, integer=True, minimum=0)),
            http_timeout_s=_num(env, "HTTP_TIMEOUT_S", 60.0, minimum=1),
            max_body_bytes=int(_num(env, "GATEKEEPER_MAX_BODY_BYTES", 25 * 1024 * 1024, integer=True, minimum=1024)),
        )
