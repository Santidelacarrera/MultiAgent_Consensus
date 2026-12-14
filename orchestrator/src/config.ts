import { ConsensusPolicy, DEFAULT_POLICY } from './types';

export interface AppConfig {
  port: number;
  busBackend: 'redis' | 'memory';
  redisUrl: string;
  /** Si no hay DATABASE_URL se usa almacenamiento en memoria. */
  databaseUrl?: string;
  apiKey?: string;
  /** Secreto del que se derivan las claves HMAC por agente. */
  busSecret: string;
  agentTimeoutMs: number;
  monthlyBudgetUsd: number;
  /** Retención (s) de los streams Redis por debate una vez concluido. */
  streamTtlSeconds: number;
  /** Debates simultáneos máximos; el resto espera en cola (protege al LLM y a Redis). */
  maxConcurrentDebates: number;
  policy: ConsensusPolicy;
  env: Record<string, string | undefined>;
}

const DEV_BUS_SECRET = 'dev-only-bus-secret-change-me';

const num = (v: string | undefined, d: number): number => {
  if (v === undefined || v === '') return d;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`valor numérico inválido: ${v}`);
  return n;
};

/** Entero dentro de [min, max]; rechaza decimales y valores fuera de rango en lugar de recortarlos. */
const int = (name: string, v: string | undefined, d: number, min: number, max: number): number => {
  const n = num(v, d);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} debe ser un entero entre ${min} y ${max} (recibido: ${v})`);
  return n;
};

const truthy = (v: string | undefined): boolean => ['1', 'true', 'yes', 'on'].includes((v ?? '').trim().toLowerCase());

export function loadConfig(env: Record<string, string | undefined> = process.env, overrides: Partial<AppConfig> = {}): AppConfig {
  const backend = (env.BUS_BACKEND ?? 'redis').toLowerCase();
  if (backend !== 'redis' && backend !== 'memory') throw new Error(`BUS_BACKEND inválido: ${backend}`);
  const cfg: AppConfig = {
    port: int('PORT', env.PORT, 3000, 1, 65_535),
    busBackend: backend,
    redisUrl: env.REDIS_URL ?? 'redis://localhost:6379',
    databaseUrl: env.DATABASE_URL || undefined,
    apiKey: env.ORCHESTRATOR_API_KEY || undefined,
    busSecret: env.BUS_SECRET || DEV_BUS_SECRET,
    agentTimeoutMs: int('AGENT_TIMEOUT_MS', env.AGENT_TIMEOUT_MS, 120_000, 1, 3_600_000),
    monthlyBudgetUsd: num(env.MONTHLY_BUDGET_USD, 1000),
    maxConcurrentDebates: num(env.MAX_CONCURRENT_DEBATES, 4),
    streamTtlSeconds: int('STREAM_TTL_SECONDS', env.STREAM_TTL_SECONDS, 7 * 86_400, 1, 365 * 86_400),
    policy: {
      ...DEFAULT_POLICY,
      maxRounds: num(env.MAX_ROUNDS, DEFAULT_POLICY.maxRounds),
      vetoOnCritical: (env.VETO_ON_CRITICAL ?? 'true').toLowerCase() !== 'false',
    },
    env,
  };
  if (!Number.isInteger(cfg.maxConcurrentDebates) || cfg.maxConcurrentDebates < 1) throw new Error('MAX_CONCURRENT_DEBATES debe ser un entero >= 1');
  if (!Number.isInteger(cfg.policy.maxRounds) || cfg.policy.maxRounds < 1) throw new Error('MAX_ROUNDS debe ser un entero >= 1');
  if (!(cfg.monthlyBudgetUsd > 0)) throw new Error('MONTHLY_BUDGET_USD debe ser > 0');
  const production = (env.NODE_ENV ?? process.env.NODE_ENV) === 'production';
  if (production) {
    if (cfg.busSecret === DEV_BUS_SECRET) throw new Error('BUS_SECRET debe configurarse en producción');
    if (cfg.busSecret.length < 16) throw new Error('BUS_SECRET debe tener al menos 16 caracteres en producción');
    // Sin API key la API de debates queda abierta: en producción sólo se permite si se pide explícitamente.
    if (!cfg.apiKey && !truthy(env.ALLOW_UNAUTHENTICATED_API)) {
      throw new Error('ORCHESTRATOR_API_KEY debe configurarse en producción (o ALLOW_UNAUTHENTICATED_API=true si la red ya está aislada)');
    }
  }
  return { ...cfg, ...overrides, policy: { ...cfg.policy, ...(overrides.policy ?? {}) } };
}
