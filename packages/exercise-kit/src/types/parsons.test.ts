import { describe, expect, it } from 'vitest';
import { buildRunPlan, checkSpec, gradeSubmission, redactSpec, verifySpec } from '../index.ts';
import {
  assembleParsons,
  indentGoLines,
  parsonsPublicId,
  parsonsReferenceAnswer,
} from './parsons.ts';
import { parseSpec } from '../index.ts';
import type { ParsonsSpec } from './parsons.ts';

const spec = {
  lines: [
    { id: 'l1', code: 'func main() {' },
    { id: 'l2', code: 'price := 1000' },
    { id: 'l3', code: 'price = price + 300' },
    { id: 'l4', code: 'fmt.Println(price)' },
    { id: 'l5', code: '}' },
  ],
  distractors: [
    {
      id: 'd1',
      code: 'price := price + 300',
      replaces: 'l3',
      misconception: 'go-basics.mc.short-decl-reassigns',
    },
  ],
};
const ids = (...authored: string[]) => authored.map(parsonsPublicId);
const grade = (order: string[], s: unknown = spec) =>
  gradeSubmission({ typeId: 'parsons', spec: s, answer: { order } });

describe('parsons', () => {
  it('shows shuffled blocks with opaque ids, never the order', () => {
    expect(checkSpec('parsons', spec)).toMatchObject({ ok: true });
    const pub = redactSpec('parsons', spec, { shuffleSeed: 'x' }) as {
      blocks: { id: string; code: string }[];
    };
    expect(pub.blocks).toHaveLength(6);
    expect(pub.blocks.map((b) => b.id)).not.toContain('l1');
    expect(pub.blocks.slice(0, 5).map((b) => b.code)).not.toEqual(spec.lines.map((l) => l.code));
  });

  it('grades the order, marking lines in place without telling positions', () => {
    expect(grade(ids('l1', 'l2', 'l3', 'l4', 'l5'))).toMatchObject({ correct: true, score: 1 });
    const swapped = grade(ids('l1', 'l3', 'l2', 'l4', 'l5'));
    expect(swapped).toMatchObject({ correct: false, score: 0.8 });
    expect(swapped.feedback.map((f) => f.code)).toContain('PARSONS_ORDER');
    const distractor = grade(ids('l1', 'l2', 'd1', 'l4', 'l5'));
    expect(distractor.misconceptionIds).toEqual(['go-basics.mc.short-decl-reassigns']);
    expect(distractor.feedback.map((f) => f.code)).toEqual(
      expect.arrayContaining(['PARSONS_DISTRACTOR', 'PARSONS_MISSING']),
    );
    expect(grade(['nope', ...ids('l1', 'l2', 'l3', 'l4', 'l5')]).correct).toBe(false);
  });

  it('accepts alternatives and treats same-code blocks as interchangeable', () => {
    const alt = {
      lines: [
        { id: 'a', code: 'x := 1' },
        { id: 'b', code: 'y := 2' },
        { id: 'c', code: '}' },
        { id: 'd', code: '}' },
      ],
      alternatives: [['b', 'a', 'c', 'd']],
    };
    expect(grade(ids('b', 'a', 'd', 'c'), alt)).toMatchObject({ correct: true });
  });

  it('indents by brace depth like gofmt', () => {
    expect(
      indentGoLines([
        'func main() {',
        'switch x {',
        'case 1:',
        'fmt.Println(1)',
        'default:',
        '}',
        '}',
      ]),
    ).toEqual([
      'func main() {',
      '\tswitch x {',
      '\tcase 1:',
      '\t\tfmt.Println(1)',
      '\tdefault:',
      '\t}',
      '}',
    ]);
  });

  it('runs the assembled program when there are checks', () => {
    const withChecks = {
      ...spec,
      lines: [
        { id: 'l0', code: 'package main' },
        { id: 'li', code: 'import "fmt"' },
        ...spec.lines,
      ],
      checks: [{ id: 'out', kind: 'stdout', text: '1300' }],
    };
    expect(checkSpec('parsons', withChecks)).toMatchObject({ ok: true });
    const parsed = parseSpec('parsons', withChecks) as ParsonsSpec;
    expect(assembleParsons(parsed, parsonsReferenceAnswer(parsed))).toBe(
      'package main\nimport "fmt"\nfunc main() {\n\tprice := 1000\n\tprice = price + 300\n\tfmt.Println(price)\n}\n',
    );
    const plan = buildRunPlan({
      typeId: 'parsons',
      spec: withChecks,
      answer: parsonsReferenceAnswer(parsed),
      purpose: 'grading',
    });
    expect(plan.runs[0]?.files[0]?.content).toContain('\tprice := 1000');
    expect(verifySpec('parsons', withChecks)).toEqual([]);
    expect((redactSpec('parsons', withChecks) as { checks: unknown[] }).checks).toHaveLength(1);
  });

  it('rejects a distractor equal to a line and entry without checks', () => {
    expect(
      verifySpec('parsons', { ...spec, distractors: [{ id: 'd1', code: '}' }] }).map((i) => i.code),
    ).toContain('PARSONS_DISTRACTOR_IS_LINE');
    expect(checkSpec('parsons', { ...spec, entry: 'Add' })).toMatchObject({ ok: false });
  });
});
