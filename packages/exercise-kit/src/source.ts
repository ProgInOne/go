import { z } from 'zod';

// Source checks (G-004): what a learner's code must or must not contain, judged on the facts the
// Go analyzer (go-runner analyzer/main.go, the standard library parser) reports. Comments and
// string contents never count as code.

export const sourceFactsSchema = z.object({
  parseError: z.string().max(10_000).nullable(),
  imports: z.array(z.string().max(500)).max(1_000),
  funcDecls: z.array(z.string().max(200)).max(1_000),
  shortVarDecls: z.array(z.string().max(200)).max(10_000),
  varDecls: z.array(z.string().max(200)).max(10_000),
  constDecls: z.array(z.string().max(200)).max(10_000),
  assigns: z.array(z.object({ name: z.string().max(200), op: z.string().max(4) })).max(10_000),
  calls: z.array(z.string().max(300)).max(10_000),
  for: z.int().min(0),
  range: z.int().min(0),
  if: z.int().min(0),
  switch: z.int().min(0),
  binaryOps: z.array(z.string().max(4)).max(10_000),
  stringLiterals: z.array(z.string().max(10_000)).max(10_000),
  numberLiterals: z.array(z.string().max(100)).max(10_000),
});
export type SourceFacts = z.infer<typeof sourceFactsSchema>;

const name = z.string().min(1).max(100);
const BINARY_OPS = ['+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=', '&&', '||'] as const;

/** One thing to look for, written in content as a one-key object: `{ shortVarDecl: price }`. */
export const sourceRuleSchema = z.union([
  z.strictObject({ shortVarDecl: name }),
  z.strictObject({ varDecl: name }),
  z.strictObject({ constDecl: name }),
  z.strictObject({ assign: name }),
  z.strictObject({ call: name }),
  z.strictObject({ funcDecl: name }),
  z.strictObject({ import: name }),
  z.strictObject({ for: z.literal(true) }),
  z.strictObject({ range: z.literal(true) }),
  z.strictObject({ if: z.literal(true) }),
  z.strictObject({ switch: z.literal(true) }),
  z.strictObject({ binaryOp: z.enum(BINARY_OPS) }),
  z.strictObject({ stringLiteral: z.string().max(1_000) }),
  z.strictObject({ stringLiteralContains: z.string().min(1).max(1_000) }),
  z.strictObject({ numberLiteral: z.string().min(1).max(50) }),
]);
export type SourceRule = z.infer<typeof sourceRuleSchema>;

/** Whether the code has what the rule names. */
export function ruleMatches(rule: SourceRule, facts: SourceFacts): boolean {
  if ('shortVarDecl' in rule) return facts.shortVarDecls.includes(rule.shortVarDecl);
  if ('varDecl' in rule) return facts.varDecls.includes(rule.varDecl);
  if ('constDecl' in rule) return facts.constDecls.includes(rule.constDecl);
  if ('assign' in rule) return facts.assigns.some((a) => a.name === rule.assign);
  if ('call' in rule) return facts.calls.includes(rule.call);
  if ('funcDecl' in rule) return facts.funcDecls.includes(rule.funcDecl);
  if ('import' in rule) return facts.imports.includes(rule.import);
  if ('for' in rule) return facts.for > 0;
  if ('range' in rule) return facts.range > 0;
  if ('if' in rule) return facts.if > 0;
  if ('switch' in rule) return facts.switch > 0;
  if ('binaryOp' in rule) return facts.binaryOps.includes(rule.binaryOp);
  if ('stringLiteral' in rule) return facts.stringLiterals.includes(rule.stringLiteral);
  if ('stringLiteralContains' in rule) {
    return facts.stringLiterals.some((s) => s.includes(rule.stringLiteralContains));
  }
  return facts.numberLiterals.includes(rule.numberLiteral);
}

/** The rule in words, for check details. */
export function describeRule(rule: SourceRule): string {
  if ('shortVarDecl' in rule) return `\`${rule.shortVarDecl} :=\`로 변수 선언`;
  if ('varDecl' in rule) return `\`var ${rule.varDecl}\` 선언`;
  if ('constDecl' in rule) return `\`const ${rule.constDecl}\` 선언`;
  if ('assign' in rule) return `\`${rule.assign}\`에 값 대입`;
  if ('call' in rule) return `\`${rule.call}\` 호출`;
  if ('funcDecl' in rule) return `\`func ${rule.funcDecl}\` 선언`;
  if ('import' in rule) return `\`import "${rule.import}"\``;
  if ('for' in rule) return '`for` 반복문';
  if ('range' in rule) return '`for … range` 반복문';
  if ('if' in rule) return '`if` 문';
  if ('switch' in rule) return '`switch` 문';
  if ('binaryOp' in rule) return `\`${rule.binaryOp}\` 연산`;
  if ('stringLiteral' in rule) return `문자열 \`${JSON.stringify(rule.stringLiteral)}\``;
  if ('stringLiteralContains' in rule) {
    return `\`${JSON.stringify(rule.stringLiteralContains)}\`가 들어간 문자열`;
  }
  return `숫자 \`${rule.numberLiteral}\``;
}

export interface SourceVerdict {
  passed: boolean;
  reason?: 'PARSE_ERROR' | 'SOURCE_MISSING' | 'SOURCE_FORBIDDEN';
  /** The first rule that failed, in words. */
  rule?: string;
}

/** All of `require` present and none of `forbid`. */
export function judgeSource(
  check: { require: readonly SourceRule[]; forbid: readonly SourceRule[] },
  facts: SourceFacts,
): SourceVerdict {
  if (facts.parseError !== null) return { passed: false, reason: 'PARSE_ERROR' };
  const missing = check.require.find((r) => !ruleMatches(r, facts));
  if (missing) return { passed: false, reason: 'SOURCE_MISSING', rule: describeRule(missing) };
  const forbidden = check.forbid.find((r) => ruleMatches(r, facts));
  if (forbidden)
    return { passed: false, reason: 'SOURCE_FORBIDDEN', rule: describeRule(forbidden) };
  return { passed: true };
}
