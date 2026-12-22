#!/usr/bin/env node
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createGoRunner, findGoToolchain } from '@proginone/go-runner';
import {
  buildContent,
  checkContent,
  Diagnostics,
  loadContent,
  renderReport,
  runCheck,
} from '@proginone/content-kit';
import { parseArgs } from 'node:util';
import { createGoLanguage, GO_LANGUAGE } from './language.ts';
import { GO_QUANTITY } from './quantity.ts';
import { runCheckStats } from './run-check.ts';

const USAGE = `사용법: content-cli <명령> [옵션]

명령
  check    콘텐츠 스키마와 참조 무결성을 검사합니다. --run을 붙이면 레슨의 실행 예제를
           실제 Go로 컴파일·실행하고 gofmt 형식인지도 검사합니다(Go 1.22 이상 필요)
  build    검사 후 content.db를 만듭니다. --include-drafts 없이 빌드하면 공개 slug 목록
           (<dir>/.published-slugs.txt)도 갱신합니다
  report   단원별 문제 수·유형 구성비·난이도 분포 표와 분량 기준 위반 목록을 출력합니다
           (G-007, 검토용, 항상 종료 코드 0)

옵션
  --dir <경로>   콘텐츠 디렉터리 (기본: ./content)
  --out <경로>   build 결과 파일 (기본: ./content/dist/content.db)
  --strict       경고도 실패로 처리합니다
  --run          check: 실행 검증도 합니다
  --go <경로>    check --run: 쓸 go 실행 파일이나 그 폴더 (기본: PATH와 OS 표준 위치)
  --frozen       check --run: 실행 기대값 파일(.generated/predict-expected.json)이 최신이
                 아니면 쓰지 않고 실패합니다(CI용)
  --markdown     report: 표를 Markdown으로 출력합니다
  --include-drafts
                 build에 검토되지 않은(draft) 문제도 넣습니다. 개발 전용이며
                 배포용 content.db에는 쓰지 않습니다`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    dir: { type: 'string', default: 'content' },
    out: { type: 'string', default: 'content/dist/content.db' },
    strict: { type: 'boolean', default: false },
    run: { type: 'boolean', default: false },
    frozen: { type: 'boolean', default: false },
    go: { type: 'string' },
    'include-drafts': { type: 'boolean', default: false },
    markdown: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

const [command] = positionals;
if (values.help || !command) {
  console.log(USAGE);
  process.exit(command ? 0 : 1);
}

function report(diagnostics: Diagnostics): boolean {
  for (const d of diagnostics.items) {
    console.log(`${d.level === 'error' ? '오류' : '경고'}  ${d.file}  ${d.message}`);
  }
  console.log(`\n오류 ${diagnostics.errorCount}개, 경고 ${diagnostics.warningCount}개`);
  return diagnostics.errorCount > 0 || (values.strict && diagnostics.warningCount > 0);
}

if (command === 'check') {
  const root = resolve(values.dir);
  if (!values.run) {
    const result = checkContent(root, { language: GO_LANGUAGE, quantity: true });
    process.exit(report(result.diagnostics) ? 1 : 0);
  }

  const lookup = await findGoToolchain(
    values.go === undefined ? {} : { configuredPath: values.go },
  );
  if (lookup.status !== 'ok') {
    console.error(
      `실행 검증에 쓸 Go를 찾지 못했습니다(${lookup.status}). Go 1.22 이상을 설치하세요.`,
    );
    process.exit(1);
  }
  const runner = createGoRunner({
    toolchain: lookup.toolchain,
    dataDir: join(tmpdir(), 'proginone-content-go-runner'),
    maxConcurrent: 4,
  });
  const started = performance.now();
  const result = await runCheck(root, {
    language: createGoLanguage(runner),
    frozen: values.frozen,
    quantity: true,
    // The Go runner already limits concurrency; tasks run one at a time to keep the old order.
    concurrency: 1,
  });
  if (result.ran) {
    const stats = runCheckStats(result.items);
    console.log(
      `실행 검증 (${lookup.toolchain.version.raw}): 예제 ${String(stats.passed)}/${String(stats.examples)}, 출력 예측 ${String(stats.predictsPassed)}/${String(stats.predicts)}, 코드 작성 ${String(stats.codeExercisesPassed)}/${String(stats.codeExercises)}, 버그 줄 찾기 ${String(stats.findBugsPassed)}/${String(stats.findBugs)}, 줄 순서 ${String(stats.parsonsPassed)}/${String(stats.parsons)} 통과, ${String(Math.round(performance.now() - started))}ms`,
    );
    for (const item of result.items) {
      for (const message of item.outcome.messages) {
        if (item.outcome.status === 'fail') console.log(`오류  ${item.file}  ${message}`);
      }
    }
    if (result.wrote.length > 0)
      console.log(`실행 기대값을 갱신했습니다: ${result.wrote.join(', ')}`);
  }
  const failed = result.items.some((item) => item.outcome.status === 'fail');
  process.exit(report(result.diagnostics) || failed ? 1 : 0);
}

if (command === 'build') {
  const out = resolve(values.out);
  const includeDrafts = values['include-drafts'];
  if (includeDrafts) {
    console.warn(
      '경고  --include-drafts: 검토되지 않은(draft) 문제를 content.db에 포함합니다.\n' +
        '      개발용 빌드입니다. 배포·실사용 content.db는 이 옵션 없이 빌드하세요.\n',
    );
  }
  const result = buildContent(resolve(values.dir), out, {
    language: GO_LANGUAGE,
    includeDrafts,
    quantity: true,
    updatePublishedSlugs: !includeDrafts,
  });
  const failed = report(result.diagnostics);
  if (result.written) {
    const s = result.stats;
    console.log(
      `content.db: ${out}\n과정 ${s.courses}, 단원 ${s.lessons}, 개념 ${s.concepts}, 문제 ${s.exercises} (미검토 제외 ${s.skippedDrafts})`,
    );
    if (includeDrafts)
      console.warn(`경고  미검토(draft) 문제 ${s.includedDrafts}개가 포함된 개발용 빌드입니다.`);
  }
  process.exit(failed || !result.written ? 1 : 0);
}

if (command === 'report') {
  const dir = resolve(values.dir);
  const diagnostics = new Diagnostics(dir);
  const source = loadContent(dir, diagnostics, { language: GO_LANGUAGE });
  if (diagnostics.errorCount > 0) {
    report(diagnostics);
    process.exit(1);
  }
  console.log(renderReport(source, GO_QUANTITY, values.markdown ? 'markdown' : 'text'));
  process.exit(0);
}

console.error(`알 수 없는 명령입니다: ${command}\n\n${USAGE}`);
process.exit(1);
