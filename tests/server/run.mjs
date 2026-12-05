/**
 * Server scenario tests: bundles tests/server/api.scenarios.ts with the Devvit
 * server modules swapped for in-memory fakes, then runs it with Node's test runner.
 *   npm run test:server
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'rolldown';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../../node_modules/.cache/server-tests/api.scenarios.mjs');

await build({
  input: path.join(here, 'api.scenarios.ts'),
  platform: 'node',
  resolve: {
    alias: {
      '@devvit/web/server': path.join(here, 'fakes/devvit-web-server.ts'),
      '@devvit/analytics/server/reddit': path.join(here, 'fakes/devvit-analytics.ts'),
    },
  },
  external: [/^node:/],
  logLevel: 'warn',
  output: { file: out, format: 'esm' },
});

const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', out], { stdio: 'inherit' });
process.exit(result.status ?? 1);
