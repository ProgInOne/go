import { describe, expect, it } from 'vitest';
import { checkSpec, gradeSubmission, redactSpec } from '../index.ts';
import { fillTemplate, referenceFill } from './fill-blank.ts';

const text = {
  template:
    'package main\n\nfunc main() {\n\tprice {{blank:op}} 1000\n\tprice = price + 300\n\t_ = price\n}',
  blanks: [
    {
      id: 'op',
      accept: [':='],
      width: 3,
      misconceptionMap: { '=': 'go.mc.assign-before-declare' },
    },
  ],
};

const grade = (spec: unknown, blanks: Record<string, string>) =>
  gradeSubmission({ typeId: 'fill_blank', spec, answer: { blanks } });

describe('fill_blank', () => {
  it('compares text blanks after normalizing spaces, linking a known wrong answer', () => {
    expect(grade(text, { op: ' := ' })).toMatchObject({ correct: true, score: 1 });
    expect(grade(text, { op: '=' })).toMatchObject({
      correct: false,
      misconceptionIds: ['go.mc.assign-before-declare'],
      feedback: [{ code: 'BLANK_WRONG', target: 'op' }],
    });
    expect(grade(text, {}).feedback[0]).toMatchObject({ code: 'BLANK_EMPTY' });
  });

  it('keeps answers out of the public spec and checks the template', () => {
    expect(redactSpec('fill_blank', text)).toEqual({
      mode: 'text',
      template: text.template,
      blanks: [{ id: 'op', width: 3 }],
    });
    expect(checkSpec('fill_blank', { ...text, template: 'x' })).toMatchObject({ ok: false });
    expect(
      checkSpec('fill_blank', {
        ...text,
        blanks: [{ id: 'op', accept: ['='], misconceptionMap: { '=': 'go.mc.x' } }],
      }),
    ).toMatchObject({ ok: false });
    expect(checkSpec('fill_blank', { ...text, mode: 'code' })).toMatchObject({ ok: false });
  });

  it('fills the template once, never expanding placeholders inside answers', () => {
    expect(fillTemplate('a {{blank:x}} b', { blanks: { x: '{{blank:x}}' } })).toBe(
      'a {{blank:x}} b',
    );
    expect(fillTemplate(text.template, referenceFill(text))).toContain('price := 1000');
  });
});
