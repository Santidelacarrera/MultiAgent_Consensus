import { Controller, Get, Header, HttpException, HttpStatus, Inject, UseGuards } from '@nestjs/common';
import { DASHBOARD_HTML } from './dashboard.html';
import { Metrics } from '../debate/metrics';
import { ApiKeyGuard } from './api_key.guard';
import { EVENT_BUS, EventBus } from '../bus/event_bus';
import { DebateStore, STORE } from '../store/store';

/** Tiempo máximo por comprobación de dependencia en /ready. */
export const READY_TIMEOUT_MS = 2000;

async function check(fn: (() => Promise<void>) | undefined): Promise<'ok' | 'error'> {
  if (!fn) return 'ok';
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      fn(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), READY_TIMEOUT_MS);
      }),
    ]);
    return 'ok';
  } catch {
    return 'error';
  } finally {
    if (timer) clearTimeout(timer);
  }
}

@Controller()
export class HealthController {
  constructor(
    private readonly metrics: Metrics,
    @Inject(EVENT_BUS) private readonly bus: EventBus,
    @Inject(STORE) private readonly store: DebateStore,
  ) {}

  /** Liveness: el proceso responde (no toca dependencias). */
  @Get('health')
  health() {
    return { status: 'ok', service: 'multiagent-consensus-orchestrator' };
  }

  /** Readiness: Redis y PostgreSQL responden. 503 si alguno falla (para balanceadores y orquestadores de contenedores). */
  @Get('ready')
  async ready() {
    const [bus, store] = await Promise.all([check(this.bus.ping?.bind(this.bus)), check(this.store.ping?.bind(this.store))]);
    const body = { status: bus === 'ok' && store === 'ok' ? 'ready' : 'unavailable', checks: { bus, store } };
    if (body.status !== 'ready') throw new HttpException(body, HttpStatus.SERVICE_UNAVAILABLE);
    return body;
  }

  /** HTML estático sin datos; los datos se piden a /v1/debates/recent con la API key. */
  @Get('dashboard')
  @Header('content-type', 'text/html; charset=utf-8')
  @Header('content-security-policy', "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'")
  dashboard() {
    return DASHBOARD_HTML;
  }

  @Get('metrics')
  @UseGuards(ApiKeyGuard)
  @Header('content-type', 'text/plain; version=0.0.4; charset=utf-8')
  prometheus() {
    return this.metrics.render();
  }
}
