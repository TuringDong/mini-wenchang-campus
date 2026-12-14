import { execFileSync } from 'node:child_process';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const source = fileURLToPath(new URL('../', import.meta.url));
const map = join(source, 'packages/map-system/maps/wenchang');
const release = process.argv.includes('--release');
const out = resolve(source, '../dist', release ? 'release' : '');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();

function replaceOnce(html, marker, replacement) {
  if (html.split(marker).length !== 2) throw new Error('Expected exactly one ' + marker);
  // A replacement function keeps dollar sequences in the bundled JS literal.
  return html.replace(marker, () => replacement);
}

let revision;
if (release) {
  if (git('rev-parse', '--show-prefix') !== 'source/' ||
      git('status', '--porcelain', '--untracked-files=all', '--', '.')) {
    throw new Error('请在项目仓库中提交或收好 source/ 的改动，再生成正式发布包。');
  }
  revision = git('rev-parse', 'HEAD');
}

const badge = await readFile(join(map, 'school-badge.jpg'));
const withBadge = replaceOnce(
  (await readFile(join(map, 'play.html'), 'utf8')).replaceAll('\r\n', '\n'),
  './school-badge.jpg', 'data:image/jpeg;base64,' + badge.toString('base64')
);
const styles = await readFile(join(map, 'ui/styles.css'), 'utf8');
const withMap = replaceOnce(withBadge, '<link rel="stylesheet" href="./map/atlas.css">',
  '<style>\n' + await readFile(join(map, 'map/atlas.css'), 'utf8') + '</style>');
const template = replaceOnce(withMap, '<link rel="stylesheet" href="./ui/styles.css">',
  '<style>\n' + styles + '</style>');
const result = await build({
  entryPoints: [join(map, 'walk.js')],
  bundle: true, format: 'iife', platform: 'browser', target: 'es2020',
  minify: true, legalComments: 'eof', write: false,
});
const js = result.outputFiles[0].text;
if (/<\/script\b/i.test(js)) throw new Error('Unexpected closing script tag in bundle');
const links = release ? ' · <a href="./source.zip">对应源码</a> · <a href="./LICENSE.md">使用许可</a>' : '';
const html = replaceOnce(
  replaceOnce(template, '<!-- release-links -->', links),
  '<script type="module" src="./walk.js"></script>', '<script>\n' + js + '</script>'
);

await mkdir(out, { recursive: true });
if (release) {
  // Run at repo root. Inside source/ Git would filter the subtree by source/ a second time.
  const archive = join(out, 'source.zip');
  git('-C', '..', 'archive', '--format=zip', '--output=' + archive, revision + ':source');
  if ((await stat(archive)).size <= 22) throw new Error('Empty source archive');
  await writeFile(join(out, 'LICENSE.md'), (await readFile(join(source, 'LICENSE'), 'utf8')).replaceAll('\r\n', '\n'));
  await writeFile(join(out, '.nojekyll'), '');
  console.log('Source revision:', revision);
}
await writeFile(join(out, 'index.html'), html);
console.log('Built', join(out, 'index.html'));
