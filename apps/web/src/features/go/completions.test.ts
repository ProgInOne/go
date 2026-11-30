import { CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { go } from '@codemirror/lang-go';
import { ensureSyntaxTree } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { goNamesSource } from './completions.ts';

/** Completes at `|` in `doc` (the marker is removed). */
function complete(doc: string, explicit = false): CompletionResult | null {
  const pos = doc.indexOf('|');
  const state = EditorState.create({ doc: doc.replace('|', ''), extensions: [go()] });
  ensureSyntaxTree(state, state.doc.length, 5_000);
  return goNamesSource(new CompletionContext(state, pos, explicit));
}
const labels = (r: CompletionResult | null) => r?.options.map((o) => o.label) ?? [];

describe('goNamesSource', () => {
  it('completes members after a known package, from after the dot', () => {
    const doc = 'package main\n\nfunc main() {\n\tfmt.Pr|\n}\n';
    const result = complete(doc);
    expect(labels(result)).toEqual(expect.arrayContaining(['Println', 'Printf', 'Print']));
    expect(result?.from).toBe(doc.indexOf('Pr'));
    expect(result?.options.find((o) => o.label === 'Println')?.info).toBe(
      '값을 공백으로 띄워 출력하고 줄을 바꿔요.',
    );
    expect(labels(complete('func f() { strings.| }'))).toContain('Contains');
  });

  it('completes keywords and predeclared names for the word being typed', () => {
    const result = complete('package main\n\nfunc main() {\n\tle|\n}\n');
    expect(labels(result)).toEqual(expect.arrayContaining(['len', 'for', 'string', 'nil']));
  });

  it('stays quiet in strings and comments, after unknown packages and without a word', () => {
    expect(complete('func f() { s := "fmt.Pr|" }')).toBeNull();
    expect(complete('func f() {\n\t// fmt.Pr|\n}')).toBeNull();
    expect(complete('func f() { x := `le|` }')).toBeNull();
    expect(complete('func f() { user.| }')).toBeNull();
    expect(complete('func f() { | }')).toBeNull();
    // Ctrl+Space asks anywhere outside strings and comments.
    expect(labels(complete('func f() { | }', true))).toContain('func');
  });
});
