import { loadConfig, type ExtendedConfig, type LoadOptions } from '@proginone/server-kit/config';
import type { AppIdentity } from '@proginone/server-kit/identity';
import { z } from 'zod';

/**
 * The Go app (G-001): production data folder `ProgInOne Go` (macOS
 * `~/Library/Application Support/ProgInOne Go`), port 4311 and web dev port 5174, so it runs side
 * by side with the JavaScript app (`ProgInOne`, 4310, 5173).
 */
export const GO_APP: AppIdentity = {
  displayName: 'ProgInOne Go',
  dataFolderName: 'ProgInOne Go',
  defaultPort: 4311,
  webDevPort: 5174,
};

/** Settings only the Go app has, on top of the shared ones. */
export const goConfigShape = {
  /** The learner's `go` binary or its folder (G-002). Unset: search PATH and standard folders. */
  goPath: z.string().min(1).optional(),
};
export const GO_CONFIG_ENV = { goPath: 'PROGINONE_GO_PATH' } as const;

export type Config = ExtendedConfig<typeof goConfigShape>;

/** Loads the Go app's configuration (environment > `<dataDir>/config.json` > defaults). */
export function loadGoConfig(
  options: Omit<LoadOptions<typeof goConfigShape>, 'extend'> = {},
): Config {
  return loadConfig(GO_APP, { ...options, extend: { shape: goConfigShape, env: GO_CONFIG_ENV } });
}
