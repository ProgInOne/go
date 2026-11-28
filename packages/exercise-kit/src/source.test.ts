import { describe, expect, it } from 'vitest';
import { describeRule, judgeSource, sourceRuleSchema, type SourceFacts } from './source.ts';

const facts = (over: Partial<SourceFacts> = {}): SourceFacts => ({
  parseError: null,
  imports: ['fmt'],
  funcDecls: ['main'],
  shortVarDecls: ['price'],
  varDecls: [],
  constDecls: [],
  assigns: [{ name: 'price', op: '=' }],
  calls: ['fmt.Println'],
  for: 0,
  range: 1,
  if: 0,
  switch: 0,
  binaryOps: ['+'],
  stringLiterals: ['가격:'],
  numberLiterals: ['1000', '300'],
  ...over,
});

const rules = (...raw: unknown[]) => raw.map((r) => sourceRuleSchema.parse(r));

describe('source rules', () => {
  it('reads one-key rules and refuses others', () => {
    expect(sourceRuleSchema.parse({ shortVarDecl: 'price' })).toEqual({ shortVarDecl: 'price' });
    expect(sourceRuleSchema.parse({ for: true })).toEqual({ for: true });
    expect(() => sourceRuleSchema.parse({ shortVarDecl: 'a', assign: 'a' })).toThrow();
    expect(() => sourceRuleSchema.parse({ binaryOp: '<<=' })).toThrow();
  });

  it('passes when every required rule is present and no forbidden one is', () => {
    expect(
      judgeSource(
        {
          require: rules({ shortVarDecl: 'price' }, { assign: 'price' }, { range: true }),
          forbid: rules({ stringLiteral: '가격: 1300' }),
        },
        facts(),
      ),
    ).toEqual({ passed: true });
  });

  it('names the first missing or forbidden rule', () => {
    expect(judgeSource({ require: rules({ for: true }), forbid: [] }, facts())).toEqual({
      passed: false,
      reason: 'SOURCE_MISSING',
      rule: '`for` 반복문',
    });
    expect(
      judgeSource(
        { require: [], forbid: rules({ stringLiteralContains: '1300' }) },
        facts({ stringLiterals: ['가격: 1300'] }),
      ),
    ).toEqual({ passed: false, reason: 'SOURCE_FORBIDDEN', rule: '`"1300"`가 들어간 문자열' });
    expect(
      judgeSource({ require: rules({ if: true }), forbid: [] }, facts({ parseError: 'x' })),
    ).toEqual({
      passed: false,
      reason: 'PARSE_ERROR',
    });
  });

  it('describes every rule kind in words', () => {
    expect(describeRule({ shortVarDecl: 'x' })).toBe('`x :=`로 변수 선언');
    expect(describeRule({ call: 'fmt.Println' })).toBe('`fmt.Println` 호출');
    expect(describeRule({ numberLiteral: '3' })).toBe('숫자 `3`');
  });
});
