// Decides what the pipeline has to build and deploy.
// Env: BASE (last good commit, empty = everything), HEAD, ALL=true to force everything.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const NODE_SERVICES = [
  'api-gateway', 'auth-service', 'user-service', 'catalog-service',
  'cart-service', 'order-service', 'payment-service', 'media-service',
];
export const ALL_SERVICES = ['web', ...NODE_SERVICES];

// Files that go into every image, or that change how images are built.
const AFFECTS_ALL = /^(package\.json|package-lock\.json|tsconfig\.base\.json|\.dockerignore|vitest\.config\.mjs|\.github\/workflows\/|scripts\/ci\/)/;
// Files that only matter to the end-to-end test.
const AFFECTS_E2E = /^(docker-compose.*\.yml|\.env\.example|scripts\/)/;

export function classify(files) {
  const services = new Set();
  let chart = false;
  let e2e = false;
  for (const file of files) {
    if (file.endsWith('.md') || file.startsWith('docs/')) continue;
    const own = file.match(/^services\/([^/]+)\//)?.[1];
    if (AFFECTS_ALL.test(file)) ALL_SERVICES.forEach((s) => services.add(s));
    else if (file.startsWith('packages/shared/')) NODE_SERVICES.forEach((s) => services.add(s));
    else if (file.startsWith('apps/web/')) services.add('web');
    else if (NODE_SERVICES.includes(own)) services.add(own);
    else if (file.startsWith('infra/helm/')) chart = true;
    else if (AFFECTS_E2E.test(file)) e2e = true;
  }
  return {
    services: ALL_SERVICES.filter((s) => services.has(s)),
    chart,
    e2e: e2e || services.size > 0,
  };
}

function changedFiles(base, head) {
  if (!base) return null;
  try {
    return execFileSync('git', ['diff', '--name-only', '--no-renames', base, head], { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean);
  } catch {
    return null; // base commit no longer exists (force push): rebuild everything
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { BASE = '', HEAD = 'HEAD', ALL, GITHUB_OUTPUT } = process.env;
  const files = ALL === 'true' ? null : changedFiles(BASE, HEAD);
  const result = files ? classify(files) : { services: ALL_SERVICES, chart: true, e2e: true };
  console.log({ base: BASE || '(none)', head: HEAD, files: files?.length ?? 'all', ...result });
  if (GITHUB_OUTPUT) {
    appendFileSync(
      GITHUB_OUTPUT,
      `services=${JSON.stringify(result.services)}\nchart=${result.chart}\ne2e=${result.e2e}\n`,
    );
  }
}
