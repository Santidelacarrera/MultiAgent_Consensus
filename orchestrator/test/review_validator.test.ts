import { makeDiff } from '../../agents/__tests__/fixtures';
import { parseDiff } from '../../agents/diff';
import { AgentReview, Finding } from '../../agents/protocol';
import { DEFAULT_PROFILES } from '../../agents/scoring';
import { InvalidMessageError, sanitizeReview } from '../src/consensus/review_validator';

const files = parseDiff(makeDiff([{ path: 'src/db.ts', added: ['const q = "SELECT * FROM t WHERE id=" + id;', 'eval(input);'] }]));

const finding = (id: string, severity: Finding['severity'], snippet: string): Finding => ({
  id,
  agent: 'red_team',
  category: 'injection',
  severity,
  confidence: 0.9,
  title: id,
  description: '',
  evidence: [{ file: 'src/db.ts', snippet, side: 'added' }],
  remediation: `arreglar ${id}`,
  scope: 'line',
});

const SQLI = finding('red_team:sqli', 'high', 'SELECT * FROM t WHERE id=');
const EVAL = finding('red_team:eval', 'critical', 'eval(input)');

const previous: AgentReview = {
  agent: 'red_team',
  round: 1,
  vote: 'reject',
  stance: 0.8,
  evidenceRisk: 0.8,
  findings: [SQLI],
  withdrawnFindingIds: [],
  defenses: [],
  conditions: [],
  rationale: '',
};

const revise = (raw: Record<string, unknown>) =>
  sanitizeReview({ raw: { agent: 'red_team', ...raw }, sender: 'red_team', round: 2, files, profile: DEFAULT_PROFILES.red_team, previousOwn: previous });

describe('sanitizeReview — invariantes de la ronda de revisión', () => {
  it('un hallazgo previo que el agente "olvida" se conserva (no se puede borrar en silencio)', () => {
    const { review } = revise({ findings: [] });
    expect(review.findings.map((f) => f.id)).toEqual(['red_team:sqli']);
    expect(review.withdrawnFindingIds).toEqual([]);
  });

  it('no permite subir la severidad de un hallazgo previo', () => {
    const { review, discrepancies } = revise({ findings: [{ ...SQLI, severity: 'critical' }] });
    expect(review.findings[0].severity).toBe('high');
    expect(discrepancies.join('\n')).toMatch(/intento de subir severidad a critical ignorado/);
  });

  it('sí permite bajar la severidad de un hallazgo previo', () => {
    const { review } = revise({ findings: [{ ...SQLI, severity: 'low' }] });
    expect(review.findings[0].severity).toBe('low');
  });

  it('un hallazgo tardío crítico se acota a medium', () => {
    const { review, discrepancies } = revise({ findings: [SQLI, EVAL] });
    expect(review.findings.find((f) => f.id === 'red_team:eval')!.severity).toBe('medium');
    expect(discrepancies.join('\n')).toMatch(/hallazgo tardío acotado de critical a medium/);
  });

  it('sólo admite retiradas y defensas de hallazgos existentes', () => {
    const { review } = revise({
      findings: [SQLI],
      withdrawnFindingIds: ['red_team:sqli', 'red_team:inventado', 42],
      defenses: [
        { findingId: 'red_team:sqli', decision: 'downgrade', newSeverity: 'low', argument: 'mitigado' },
        { findingId: 'red_team:inventado', decision: 'maintain' },
        { findingId: 'red_team:sqli', decision: 'ignorar' },
      ],
    });
    expect(review.withdrawnFindingIds).toEqual(['red_team:sqli']);
    expect(review.defenses).toEqual([{ findingId: 'red_team:sqli', decision: 'downgrade', newSeverity: 'low', argument: 'mitigado' }]);
  });

  it('rechaza revisiones malformadas o suplantadas', () => {
    expect(() => sanitizeReview({ raw: null, sender: 'red_team', round: 1, files, profile: DEFAULT_PROFILES.red_team })).toThrow(InvalidMessageError);
    expect(() => sanitizeReview({ raw: { agent: 'architect', findings: [] }, sender: 'red_team', round: 1, files, profile: DEFAULT_PROFILES.red_team })).toThrow(/enviada por red_team/);
    expect(() => sanitizeReview({ raw: { agent: 'red_team', findings: [{ id: 'x', severity: 'enorme' }] }, sender: 'red_team', round: 1, files, profile: DEFAULT_PROFILES.red_team })).toThrow(/severidad inválida/);
  });
});
