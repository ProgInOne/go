import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import envPaths from 'env-paths';
import { describe, expect, it } from 'vitest';
import { GO_APP, loadGoConfig } from './app.ts';

const tmp = () => mkdtempSync(join(tmpdir(), 'proginone-config-'));

describe('loadGoConfig', () => {
  it('names the production data folder ProgInOne Go (G-001)', () => {
    // Checked through env-paths only: loading a production config would read the real folder.
    expect(GO_APP.dataFolderName).toBe('ProgInOne Go');
    expect(envPaths(GO_APP.dataFolderName, { suffix: '' }).data).toMatch(/ProgInOne Go$/);
  });

  it('uses port 4311 and <repo>/.data in development', () => {
    const repo = tmp();
    expect(loadGoConfig({ env: {}, repoRoot: repo })).toMatchObject({
      port: 4311,
      dataDir: join(repo, '.data'),
      mode: 'development',
    });
  });

  it('reads goPath from PROGINONE_GO_PATH over config.json (G-002)', () => {
    const dataDir = tmp();
    writeFileSync(join(dataDir, 'config.json'), JSON.stringify({ goPath: '/from/file' }));
    expect(loadGoConfig({ env: { PROGINONE_DATA_DIR: dataDir } }).goPath).toBe('/from/file');
    expect(
      loadGoConfig({ env: { PROGINONE_DATA_DIR: dataDir, PROGINONE_GO_PATH: '/from/env' } }).goPath,
    ).toBe('/from/env');
    expect(loadGoConfig({ env: { PROGINONE_DATA_DIR: tmp() } }).goPath).toBeUndefined();
  });
});
