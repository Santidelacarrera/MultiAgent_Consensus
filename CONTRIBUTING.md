# Cómo contribuir

1. Crea una rama desde `main` (`feat/…`, `fix/…`, `chore/…`).
2. Requisitos: Node.js 22 o superior (ver `.nvmrc`; `nvm use` lo selecciona) y Python 3.11 o superior.
   Instala dependencias: `npm ci`, y para Python `pip install -r gatekeeper/requirements-dev.txt` y
   `pip install -e 'rag_consensus[dev]'`.
3. Antes de abrir el pull request, ejecuta lo mismo que el CI:

   ```bash
   npm run check                                   # ESLint, tipos, Jest y build
   npm run test:coverage                           # umbral de cobertura
   (cd gatekeeper && ruff check --config ../ruff.toml . && python -m mypy app && python -m pytest -q)
   (cd rag_consensus && ruff check --config ../ruff.toml . && python -m mypy --strict src tests && python -m pytest -q)
   ```

4. Añade o ajusta tests para cada cambio de comportamiento. Un test debe fallar sin tu cambio.
5. Describe en el pull request el antes y el después, y anota el cambio en `CHANGELOG.md`.

## Convenciones

- TypeScript en modo `strict`; sin `any` salvo en tests.
- Python con `mypy --strict` y `ruff`.
- Los valores de configuración inválidos deben **fallar al arrancar** con un mensaje claro, no recortarse en silencio.
- Todo lo que entra por la red (webhooks, API) se valida y, si falta algo, responde `4xx` en lugar de `500`.
- Nada de secretos en el código ni en los tests: usa `.env` (ignorado) y `.env.example` como plantilla.
