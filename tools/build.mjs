// site/ 와 src/app.mjs → dist/
import { cpSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const at = createRequire(new URL('../../app/package.json', import.meta.url)).resolve('rolldown');
const { build } = await import(pathToFileURL(at).href);
rmSync('dist', { recursive: true, force: true });
cpSync('site', 'dist', { recursive: true });
await build({ input: 'src/app.mjs', output: { file: 'dist/app.js', format: 'esm', minify: true } });
