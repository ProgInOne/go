import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { syntaxTree } from '@codemirror/language';

/**
 * Go names for the editor's autocomplete (설정 > 학습 방식 > 자동 완성, off by default), on top of
 * `@codemirror/lang-go`'s snippets and local names: keywords, predeclared types and functions, and
 * members of the standard packages beginner programs use. A fixed list in the browser; no
 * language server. Descriptions are short Korean notes for learners.
 */

const kw = (label: string, info: string): Completion => ({ label, type: 'keyword', info });
const ty = (label: string, info: string): Completion => ({ label, type: 'type', info });
const fn = (label: string, detail: string, info: string): Completion => ({
  label,
  type: 'function',
  detail,
  info,
});

export const GO_KEYWORDS: readonly Completion[] = [
  kw('break', '반복이나 switch를 빠져나가요.'),
  kw('case', 'switch·select의 한 경우예요.'),
  kw('const', '바뀌지 않는 값(상수)을 선언해요.'),
  kw('continue', '반복의 다음 차례로 넘어가요.'),
  kw('default', 'switch·select에서 어느 case에도 맞지 않을 때예요.'),
  kw('defer', '함수가 끝날 때 실행할 호출을 미뤄 둬요.'),
  kw('else', 'if 조건이 거짓일 때 실행해요.'),
  kw('for', 'Go의 유일한 반복문이에요.'),
  kw('func', '함수를 선언해요.'),
  kw('go', '함수를 고루틴으로 동시에 실행해요.'),
  kw('if', '조건이 참일 때 실행해요.'),
  kw('import', '패키지를 가져와요.'),
  kw('package', '파일이 속한 패키지를 정해요.'),
  kw('range', '슬라이스·맵·문자열 등을 차례로 돌아요.'),
  kw('return', '함수에서 값을 돌려주고 끝내요.'),
  kw('struct', '여러 필드를 묶은 타입을 만들어요.'),
  kw('switch', '값에 따라 여러 경우로 나눠요.'),
  kw('type', '새 타입을 선언해요.'),
  kw('var', '변수를 선언해요.'),
  kw('map', '키와 값을 짝지은 맵 타입이에요.'),
  kw('chan', '고루틴 사이에 값을 주고받는 채널 타입이에요.'),
  kw('interface', '메서드 모음으로 정한 타입이에요.'),
  kw('select', '여러 채널 연산 중 준비된 것을 골라요.'),
  kw('goto', '레이블로 건너뛰어요.'),
  kw('fallthrough', 'switch에서 다음 case로 이어서 실행해요.'),
];

export const GO_PREDECLARED: readonly Completion[] = [
  ty('int', '정수'),
  ty('int64', '64비트 정수'),
  ty('float64', '64비트 실수'),
  ty('string', '문자열'),
  ty('bool', '참·거짓'),
  ty('byte', 'uint8과 같은 바이트'),
  ty('rune', 'int32와 같은 유니코드 문자'),
  ty('error', '오류를 나타내는 인터페이스'),
  ty('any', '어떤 값이든 담는 타입(interface{})'),
  { label: 'true', type: 'constant', info: '참' },
  { label: 'false', type: 'constant', info: '거짓' },
  { label: 'nil', type: 'constant', info: '포인터·슬라이스·맵 등의 빈 값' },
  fn('len', 'len(v)', '길이를 돌려줘요(문자열은 바이트 수).'),
  fn('cap', 'cap(v)', '슬라이스·채널의 용량을 돌려줘요.'),
  fn('append', 'append(s, x...)', '슬라이스 끝에 값을 붙인 슬라이스를 돌려줘요.'),
  fn('make', 'make(T, n)', '슬라이스·맵·채널을 만들어요.'),
  fn('new', 'new(T)', 'T의 0 값을 가리키는 포인터를 만들어요.'),
  fn('delete', 'delete(m, key)', '맵에서 키를 지워요.'),
  fn('copy', 'copy(dst, src)', '슬라이스를 복사하고 복사한 개수를 돌려줘요.'),
  fn('panic', 'panic(v)', '프로그램을 멈추는 패닉을 일으켜요.'),
  fn('min', 'min(x, y...)', '가장 작은 값을 돌려줘요(Go 1.21+).'),
  fn('max', 'max(x, y...)', '가장 큰 값을 돌려줘요(Go 1.21+).'),
];

/** Members by package name, for `pkg.` completion. */
export const GO_PACKAGE_MEMBERS: Readonly<Record<string, readonly Completion[]>> = {
  fmt: [
    fn('Println', 'Println(a ...any)', '값을 공백으로 띄워 출력하고 줄을 바꿔요.'),
    fn('Print', 'Print(a ...any)', '값을 출력해요. 줄을 바꾸지 않아요.'),
    fn('Printf', 'Printf(format string, a ...any)', '형식(%d, %s, %v 등)에 맞춰 출력해요.'),
    fn('Sprintf', 'Sprintf(format string, a ...any) string', '형식에 맞춘 문자열을 돌려줘요.'),
    fn('Sprint', 'Sprint(a ...any) string', '값을 이어 붙인 문자열을 돌려줘요.'),
    fn('Sprintln', 'Sprintln(a ...any) string', 'Println처럼 만든 문자열을 돌려줘요.'),
    fn('Errorf', 'Errorf(format string, a ...any) error', '형식에 맞춘 오류를 만들어요.'),
    fn('Scanln', 'Scanln(a ...any) (int, error)', '한 줄을 읽어 변수에 넣어요.'),
    fn('Scan', 'Scan(a ...any) (int, error)', '공백으로 나뉜 값을 읽어 변수에 넣어요.'),
  ],
  strings: [
    fn('Contains', 'Contains(s, substr string) bool', 's에 substr이 들어 있는지 알려 줘요.'),
    fn('HasPrefix', 'HasPrefix(s, prefix string) bool', 's가 prefix로 시작하는지 알려 줘요.'),
    fn('HasSuffix', 'HasSuffix(s, suffix string) bool', 's가 suffix로 끝나는지 알려 줘요.'),
    fn('Index', 'Index(s, substr string) int', 'substr이 처음 나오는 위치(없으면 -1)예요.'),
    fn('Split', 'Split(s, sep string) []string', 'sep으로 나눈 조각들을 돌려줘요.'),
    fn('Join', 'Join(elems []string, sep string) string', '조각들을 sep으로 이어 붙여요.'),
    fn('Repeat', 'Repeat(s string, count int) string', 's를 count번 반복해요.'),
    fn('Replace', 'Replace(s, old, new string, n int) string', 'old를 new로 n번 바꿔요.'),
    fn('ReplaceAll', 'ReplaceAll(s, old, new string) string', 'old를 모두 new로 바꿔요.'),
    fn('ToUpper', 'ToUpper(s string) string', '대문자로 바꿔요.'),
    fn('ToLower', 'ToLower(s string) string', '소문자로 바꿔요.'),
    fn('TrimSpace', 'TrimSpace(s string) string', '앞뒤 공백을 지워요.'),
    fn('Fields', 'Fields(s string) []string', '공백으로 나눈 단어들을 돌려줘요.'),
  ],
  strconv: [
    fn('Itoa', 'Itoa(i int) string', '정수를 문자열로 바꿔요.'),
    fn('Atoi', 'Atoi(s string) (int, error)', '문자열을 정수로 바꿔요.'),
    fn(
      'ParseFloat',
      'ParseFloat(s string, bitSize int) (float64, error)',
      '문자열을 실수로 바꿔요.',
    ),
    fn('FormatInt', 'FormatInt(i int64, base int) string', '정수를 base진법 문자열로 바꿔요.'),
    fn('ParseBool', 'ParseBool(str string) (bool, error)', '"true"·"false"를 bool로 바꿔요.'),
  ],
  math: [
    fn('Sqrt', 'Sqrt(x float64) float64', '제곱근이에요.'),
    fn('Pow', 'Pow(x, y float64) float64', 'x의 y제곱이에요.'),
    fn('Abs', 'Abs(x float64) float64', '절댓값이에요.'),
    fn('Floor', 'Floor(x float64) float64', '내림한 값이에요.'),
    fn('Ceil', 'Ceil(x float64) float64', '올림한 값이에요.'),
    fn('Round', 'Round(x float64) float64', '반올림한 값이에요.'),
    fn('Max', 'Max(x, y float64) float64', '둘 중 큰 값이에요.'),
    fn('Min', 'Min(x, y float64) float64', '둘 중 작은 값이에요.'),
    { label: 'Pi', type: 'constant', detail: 'Pi', info: '원주율 π예요.' },
    { label: 'MaxInt', type: 'constant', detail: 'MaxInt', info: 'int의 가장 큰 값이에요.' },
  ],
};

/** Inside a string, rune or comment: no completion there. */
const QUIET_NODES = new Set(['String', 'Rune', 'LineComment', 'BlockComment']);

/**
 * The Go names source: `pkg.Name` after a known package, otherwise keywords and predeclared names
 * for the word being typed (or anywhere on an explicit Ctrl+Space).
 */
export function goNamesSource(context: CompletionContext): CompletionResult | null {
  const node = syntaxTree(context.state).resolveInner(context.pos, -1);
  for (let n: typeof node | null = node; n; n = n.parent) {
    if (QUIET_NODES.has(n.name)) return null;
  }
  const member = context.matchBefore(/\b[a-z]+\.\w*$/);
  if (member) {
    const dot = member.text.indexOf('.');
    const options = GO_PACKAGE_MEMBERS[member.text.slice(0, dot)];
    if (!options) return null;
    return { from: member.from + dot + 1, options, validFor: /^\w*$/ };
  }
  const word = context.matchBefore(/\w+$/);
  if (!word && !context.explicit) return null;
  return {
    from: word?.from ?? context.pos,
    options: [...GO_KEYWORDS, ...GO_PREDECLARED],
    validFor: /^\w*$/,
  };
}
