import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { parseArgs, runCli, USAGE } from '../src/cli';

const EXAMPLES = join(__dirname, '..', '..', 'examples');

function capture() {
  const out: string[] = [];
  const err: string[] = [];
  // Sin claves de proveedores: el LLM cae al modo heurístico determinista.
  const env: NodeJS.ProcessEnv = { NODE_ENV: 'test' };
  return { out, err, io: { out: (l: string) => void out.push(l), err: (l: string) => void err.push(l), env } };
}

describe('CLI — parseArgs', () => {
  it('acepta el fichero antes o después de --title (el valor de --title no es el fichero)', () => {
    expect(parseArgs(['--title', 'Mi PR', 'a.diff'])).toEqual({ file: 'a.diff', title: 'Mi PR', json: false });
    expect(parseArgs(['a.diff', '--title', 'Mi PR', '--json'])).toEqual({ file: 'a.diff', title: 'Mi PR', json: true });
    expect(parseArgs(['--title=Otro', 'a.diff'])).toEqual({ file: 'a.diff', title: 'Otro', json: false });
  });

  it('usa el nombre del fichero como título por defecto', () => {
    expect(parseArgs(['a.diff'])).toEqual({ file: 'a.diff', title: 'a.diff', json: false });
  });

  it.each([
    [[], 'falta el fichero'],
    [['--title'], '--title necesita un valor'],
    [['--title', '--json', 'a.diff'], '--title necesita un valor'],
    [['a.diff', '--verbose'], 'opción desconocida'],
    [['a.diff', 'b.diff'], 'argumento inesperado'],
  ])('rechaza %j', (argv, msg) => {
    const r = parseArgs(argv);
    expect('error' in r && r.error).toContain(msg);
  });
});

describe('CLI — runCli', () => {
  it('error de uso → código 2 y muestra la ayuda', async () => {
    const c = capture();
    expect(await runCli([], c.io)).toBe(2);
    expect(c.err).toContain(USAGE);
    expect(c.out).toHaveLength(0);
  });

  it('fichero inexistente → código 2 con mensaje claro', async () => {
    const c = capture();
    expect(await runCli([join(tmpdir(), 'no-existe-xyz.diff')], c.io)).toBe(2);
    expect(c.err.join('\n')).toMatch(/no se pudo leer/);
  });

  it('diff con secreto → REJECTED (código 1) y la minuta lleva el título', async () => {
    const c = capture();
    const code = await runCli(['--title', 'Añade config AWS', join(EXAMPLES, 'risky_secret.diff')], c.io);
    expect(code).toBe(1);
    expect(c.out.join('\n')).toContain('Añade config AWS');
  });

  it('diff limpio con --json → APPROVED (código 0) y JSON válido', async () => {
    const c = capture();
    const code = await runCli([join(EXAMPLES, 'clean.diff'), '--json'], c.io);
    expect(code).toBe(0);
    const parsed = JSON.parse(c.out.join('\n')) as { decision: string };
    expect(parsed.decision).toBe('APPROVED');
  });

  it('diff vacío no rompe el CLI', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cli-'));
    const file = join(dir, 'empty.diff');
    writeFileSync(file, '');
    const c = capture();
    const code = await runCli([file], c.io);
    expect([0, 1, 3]).toContain(code);
    expect(c.out.length).toBe(1);
  });
});
