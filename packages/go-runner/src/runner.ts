import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { compileGo, type CompileResult, type GoWorkDirs, type SourceFile } from './compile.ts';
import { formatGo, type FormatResult } from './gofmt.ts';
import { runWasm, type RunOptions, type RunResult } from './run.ts';
import type { GoToolchain } from './toolchain.ts';

export type GoRunResult =
  | { phase: 'compile'; compile: Exclude<CompileResult, { ok: true }> }
  | { phase: 'run'; compileMs: number; run: RunResult };

export interface GoRunRequest {
  files: SourceFile[];
  stdin?: string;
  randomSeed?: number;
  limits?: Pick<RunOptions, 'timeoutMs' | 'memoryLimitBytes' | 'outputLimitBytes'> & {
    compileTimeoutMs?: number;
  };
}

/** What the source analyzer reported (G-004); `facts` is untrusted JSON for the caller to validate. */
export type AnalyzeResult = { ok: true; facts: unknown } | { ok: false; reason: string };

export interface GoRunner {
  readonly toolchain: GoToolchain;
  run(request: GoRunRequest): Promise<GoRunResult>;
  /**
   * Reads Go source with the standard library parser in the same sandbox (analyzer/main.go,
   * compiled once per runner) and returns the facts source checks look for.
   */
  analyze(source: string): Promise<AnalyzeResult>;
  format(source: string): Promise<FormatResult>;
  /** Compiles an empty program once so the first learner run does not pay for the cold cache. */
  prewarm(): Promise<void>;
}

export interface CreateGoRunnerOptions {
  toolchain: GoToolchain;
  /** A folder under the app data folder; the runner keeps its build cache and temp files here. */
  dataDir: string;
  /** Runs at the same time across the server (G-002); the rest wait their turn. */
  maxConcurrent?: number;
}

class Semaphore {
  private active = 0;
  private readonly waiting: (() => void)[] = [];
  private readonly limit: number;
  constructor(limit: number) {
    this.limit = limit;
  }

  async use<T>(task: () => Promise<T>): Promise<T> {
    if (this.active >= this.limit) {
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    }
    this.active += 1;
    try {
      return await task();
    } finally {
      this.active -= 1;
      this.waiting.shift()?.();
    }
  }
}

const ANALYZER_SOURCE = new URL('../analyzer/main.go', import.meta.url);

export function createGoRunner(options: CreateGoRunnerOptions): GoRunner {
  const dirs: GoWorkDirs = {
    cache: join(options.dataDir, 'go-build'),
    work: join(options.dataDir, 'work'),
  };
  const gate = new Semaphore(options.maxConcurrent ?? 2);
  const { toolchain } = options;

  const run = (request: GoRunRequest) =>
    gate.use(async (): Promise<GoRunResult> => {
      const compile = await compileGo({
        toolchain,
        dirs,
        files: request.files,
        ...(request.limits?.compileTimeoutMs === undefined
          ? {}
          : { timeoutMs: request.limits.compileTimeoutMs }),
      });
      if (!compile.ok) return { phase: 'compile', compile };
      const result = await runWasm({
        wasm: compile.wasm,
        ...(request.stdin === undefined ? {} : { stdin: request.stdin }),
        ...(request.randomSeed === undefined ? {} : { randomSeed: request.randomSeed }),
        ...request.limits,
      });
      return { phase: 'run', compileMs: compile.durationMs, run: result };
    });

  /** The analyzer, compiled with the learner's Go the first time it is needed. */
  let analyzer: Promise<Uint8Array> | null = null;
  const analyzerWasm = () =>
    (analyzer ??= (async () => {
      const content = await readFile(ANALYZER_SOURCE, 'utf8');
      const compiled = await compileGo({ toolchain, dirs, files: [{ name: 'main.go', content }] });
      if (!compiled.ok) {
        throw new Error(
          `source analyzer did not compile: ${'output' in compiled ? compiled.output : compiled.reason}`,
        );
      }
      return compiled.wasm;
    })().catch((error: unknown) => {
      analyzer = null; // try again next time
      throw error;
    }));

  const analyze = (source: string) =>
    gate.use(async (): Promise<AnalyzeResult> => {
      let wasm: Uint8Array;
      try {
        wasm = await analyzerWasm();
      } catch (error) {
        return { ok: false, reason: error instanceof Error ? error.message : String(error) };
      }
      // runWasm works on its own memory-limited copy, so the cached bytes stay usable.
      const result = await runWasm({ wasm, stdin: source, timeoutMs: 5_000 });
      if (result.reason !== 'exit' || result.exitCode !== 0) {
        return { ok: false, reason: `analyzer ${result.reason}` };
      }
      try {
        return { ok: true, facts: JSON.parse(result.stdout) as unknown };
      } catch {
        return { ok: false, reason: 'analyzer printed no JSON' };
      }
    });

  return {
    toolchain,
    run,
    analyze,
    format: (source) => formatGo({ toolchain, workDir: dirs.work, source }),
    async prewarm() {
      await mkdir(dirs.work, { recursive: true });
      await run({
        files: [
          {
            name: 'main.go',
            content: 'package main\n\nimport "fmt"\n\nfunc main() { fmt.Print("") }\n',
          },
        ],
      });
    },
  };
}
