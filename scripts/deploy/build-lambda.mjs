import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, readdirSync, cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const out = '/tmp/opencode/deploy/tsc-out';
rmSync(out, { recursive: true, force: true });
mkdirSync('/tmp/opencode/deploy', { recursive: true });

const tsconfig = {
  compilerOptions: {
    outDir: out,
    rootDir: root,
    module: 'commonjs',
    target: 'es2022',
    esModuleInterop: true,
    skipLibCheck: true,
    emitDecoratorMetadata: true,
    experimentalDecorators: true,
    moduleResolution: 'node',
    resolveJsonModule: true,
    declaration: false,
    sourceMap: false,
    baseUrl: root,
    paths: {
      '@org/shared-api': ['libs/shared/api/src/index.ts'],
      '@org/shared-types': ['libs/shared/types/src/index.ts'],
      '@org/catalog-api': ['libs/catalog/api/src/index.ts'],
      '@org/checkout-api': ['libs/checkout/api/src/index.ts'],
      '@org/customer-api': ['libs/customer/api/src/index.ts'],
      '@org/delivery-api': ['libs/delivery/api/src/index.ts'],
      '@org/payment-api': ['libs/payment/api/src/index.ts'],
      '@org/auth-api': ['libs/auth/api/src/index.ts'],
    },
  },
  include: [path.join(root, 'apps/api/src/**/*.ts'), path.join(root, 'libs/**/src/**/*.ts')],
  exclude: ['**/*.spec.ts', '**/*.test.ts', '**/node_modules/**', '**/dist/**'],
};
writeFileSync('/tmp/opencode/tsconfig.lambda.json', JSON.stringify(tsconfig));
try {
  execSync('pnpm exec tsc -p /tmp/opencode/tsconfig.lambda.json --noEmitOnError false', { stdio: 'inherit' });
} catch {
  console.log('tsc finished with errors (output may still be emitted)');
}

const esbuildPkg = readdirSync(path.join(root, 'node_modules/.pnpm')).find((x) => x.startsWith('esbuild@'));
if (!esbuildPkg) throw new Error('esbuild not found in pnpm store');
const esbuild = await import(pathToFileURL(path.join(root, 'node_modules/.pnpm', esbuildPkg, 'node_modules/esbuild/lib/main.js')).href);

const aliases = {
  '@org/shared-api': path.join(out, 'libs/shared/api/src/index.js'),
  '@org/shared-types': path.join(out, 'libs/shared/types/src/index.js'),
  '@org/catalog-api': path.join(out, 'libs/catalog/api/src/index.js'),
  '@org/checkout-api': path.join(out, 'libs/checkout/api/src/index.js'),
  '@org/customer-api': path.join(out, 'libs/customer/api/src/index.js'),
  '@org/delivery-api': path.join(out, 'libs/delivery/api/src/index.js'),
  '@org/payment-api': path.join(out, 'libs/payment/api/src/index.js'),
  '@org/auth-api': path.join(out, 'libs/auth/api/src/index.js'),
};
const aliasPlugin = { name: 'aliases', setup(build) { build.onResolve({ filter: /^@org\// }, (args) => ({ path: aliases[args.path] })); } };

mkdirSync(path.join(root, 'apps/api/dist-lambda'), { recursive: true });
await esbuild.build({
  entryPoints: [path.join(out, 'apps/api/src/lambda.js')],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  outfile: path.join(root, 'apps/api/dist-lambda/main.js'),
  plugins: [aliasPlugin],
  absWorkingDir: root,
  nodePaths: [path.join(root, 'node_modules')],
  external: ['@nestjs/microservices','@nestjs/microservices/microservices-module','@nestjs/websockets','@nestjs/websockets/socket-module','class-transformer/storage','@fastify/static'],
  keepNames: true,
  logLevel: 'warning',
});

// Copy Prisma engine for Lambda (rhel) if present
const prismaDir = readdirSync(path.join(root, 'node_modules/.pnpm')).find((x) => x.startsWith('@prisma+client@'));
if (prismaDir) {
  const clientDir = path.join(root, 'node_modules/.pnpm', prismaDir, 'node_modules/.prisma/client');
  for (const name of ['libquery_engine-rhel-openssl-3.0.x.so.node', 'schema.prisma']) {
    const src = path.join(clientDir, name);
    if (existsSync(src)) cpSync(src, path.join(root, 'apps/api/dist-lambda', name));
  }
}
console.log('Lambda bundle built');
