/**
 * CLI de demostración: ejecuta un debate completo en local (bus en memoria, sin Redis ni Postgres)
 * sobre un diff unificado y escribe la minuta en stdout.
 *
 *   npx ts-node orchestrator/src/cli.ts examples/risky_secret.diff [--title "Mi PR"] [--json]
 *
 * Códigos de salida: 0 aprobado, 1 rechazado, 3 sin consenso/escalado, 2 error de uso o ejecución.
 */
import { readFileSync } from 'fs';
import { createAgents } from '../../agents';
import { createLlmProvider } from '../../agents/llm';
import { AGENT_IDS } from '../../agents/protocol';
import { MemoryBus } from './bus/memory_bus';
import { agentKey } from './bus/signing';
import { loadConfig } from './config';
import { AgentWorker } from './debate/agent_worker';
import { DebateEngine } from './debate/debate_engine';
import { renderMinutes } from './debate/minutes';

export const USAGE = 'uso: cli.ts <fichero.diff> [--title "..."] [--json]';

export interface CliArgs {
  file: string;
  title: string;
  json: boolean;
}

/** Interpreta los argumentos. Devuelve un mensaje de error en lugar de lanzar para que el llamador decida. */
export function parseArgs(argv: readonly string[]): CliArgs | { error: string } {
  let file: string | undefined;
  let title: string | undefined;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') {
      json = true;
    } else if (arg === '--title') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) return { error: '--title necesita un valor' };
      title = value;
      i++;
    } else if (arg.startsWith('--title=')) {
      title = arg.slice('--title='.length);
    } else if (arg.startsWith('--')) {
      return { error: `opción desconocida: ${arg}` };
    } else if (file === undefined) {
      file = arg;
    } else {
      return { error: `argumento inesperado: ${arg}` };
    }
  }
  if (!file) return { error: 'falta el fichero .diff' };
  return { file, title: title ?? file, json };
}

export interface CliIo {
  out: (line: string) => void;
  err: (line: string) => void;
  env: NodeJS.ProcessEnv;
}

/** Ejecuta el debate y devuelve el código de salida en lugar de terminar el proceso (testeable). */
export async function runCli(argv: readonly string[], io: CliIo): Promise<number> {
  const parsed = parseArgs(argv);
  if ('error' in parsed) {
    io.err(parsed.error);
    io.err(USAGE);
    return 2;
  }
  let diff: string;
  try {
    diff = readFileSync(parsed.file, 'utf8');
  } catch (e) {
    io.err(`no se pudo leer ${parsed.file}: ${(e as Error).message}`);
    return 2;
  }

  const config = loadConfig({ ...io.env, BUS_BACKEND: 'memory', BUS_SECRET: io.env.BUS_SECRET ?? 'cli-secret' });
  const bus = new MemoryBus();
  const agents = createAgents({ llm: createLlmProvider(io.env), monthlyBudgetUsd: config.monthlyBudgetUsd });
  const workers = AGENT_IDS.map((id) => {
    (agents[id] as unknown as { signingKey: string }).signingKey = agentKey(config.busSecret, id);
    return new AgentWorker(agents[id], bus);
  });
  try {
    for (const w of workers) await w.start();
    const engine = new DebateEngine({ bus, busSecret: config.busSecret, agents: [...AGENT_IDS], policy: config.policy, agentTimeoutMs: config.agentTimeoutMs });
    const result = await engine.run('cli-debate', {
      id: 'local:cli/demo#1',
      provider: 'local',
      repo: 'cli/demo',
      number: 1,
      title: parsed.title,
      headSha: 'c0ffee0',
      diff,
    });
    io.out(parsed.json ? JSON.stringify(result, null, 2) : renderMinutes(result));
    return result.decision === 'APPROVED' ? 0 : result.decision === 'REJECTED' ? 1 : 3;
  } finally {
    for (const w of workers) await w.stop();
    await bus.close();
  }
}

/* istanbul ignore next -- punto de entrada del proceso */
if (require.main === module) {
  runCli(process.argv.slice(2), { out: (l) => console.log(l), err: (l) => console.error(l), env: process.env })
    .then((code) => process.exit(code))
    .catch((e: unknown) => {
      console.error(e);
      process.exit(2);
    });
}
