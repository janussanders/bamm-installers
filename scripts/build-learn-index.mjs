#!/usr/bin/env node
// Writes site/learn/index.html from the published artifact.json files.
// node scripts/build-learn-index.mjs site
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const site = process.argv[2] || 'site';
const learn = join(site, 'learn');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const items = existsSync(learn)
  ? readdirSync(learn).map((d) => join(learn, d, 'artifact.json')).filter(existsSync).map((f) => JSON.parse(readFileSync(f, 'utf8')))
      .filter((a) => a.status === 'published')
  : [];
const tracks = [['buy', 'Is B.A.M.M! for me?'], ['setup', 'Get B.A.M.M! running'], ['use', "You’re invited..."], ['discovery', 'Discovery']];
const section = ([t, h]) => {
  const list = items.filter((a) => a.track === t);
  if (!list.length) return '';
  return `<h2>${h}</h2>${list.map((a) => `<a class="card" href="./${esc(a.id)}/"><b>${esc(a.title)}</b><span>${esc(a.summary)}</span></a>`).join('\n')}`;
};
// B.A.M.M! store colors, with the Test Us bar on top.
writeFileSync(join(learn, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'none'">
<title>B.A.M.M! Learn</title>
<style>:root{color-scheme:dark}body{margin:0;background:oklch(0.145 0 0);color:oklch(0.985 0 0);font:16px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:720px;margin:0 auto;padding:40px 20px 56px}h1{margin:0;font-size:44px;line-height:1.1;text-align:center}h1 em{font-style:normal;color:oklch(0.646 0.222 280)}
h2{font-size:20px;margin:32px 0 12px}.lead{text-align:center;color:oklch(0.708 0 0);margin:10px 0 0}
.card{display:block;padding:16px 18px;margin:0 0 12px;border-radius:12px;background:oklch(0.205 0 0);border:1px solid oklch(1 0 0 / 0.1);color:inherit;text-decoration:none}
.card:hover{border-color:oklch(0.646 0.222 280)}.card b{display:block;color:oklch(0.76 0.15 285);font-size:18px}.card span{color:oklch(0.708 0 0);font-size:14px}
.store{display:inline-block;margin-top:20px;padding:11px 20px;border-radius:10px;background:oklch(0.646 0.222 280);color:oklch(0.985 0 0);text-decoration:none;font-weight:600}
a:focus-visible{outline:3px solid oklch(0.76 0.15 285);outline-offset:2px}</style>
</head><body>
<style>.testus{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:12px 16px;margin:0;background:oklch(0.145 0 0);border-bottom:1px solid oklch(1 0 0 / 0.1);font:600 15px/1.2 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}.testus strong{color:oklch(0.985 0 0);font-size:16px;margin-right:4px}.testus a.brand{border:0;background:none;padding:0 4px;margin-right:12px;font-size:20px;font-weight:800;letter-spacing:-0.02em}.testus a.brand em{font-style:normal;color:oklch(0.646 0.222 280)}@media(max-width:560px){.testus a.brand{flex-basis:100%;justify-content:center;margin:0;min-height:32px}}.testus a{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:10px;border:1px solid oklch(1 0 0 / 0.2);color:oklch(0.985 0 0);text-decoration:none}.testus a:hover{border-color:oklch(0.646 0.222 280);background:oklch(0.646 0.222 280 / 0.18)}.testus a[aria-current="page"]{background:oklch(0.646 0.222 280);border-color:oklch(0.646 0.222 280)}.testus a:focus-visible{outline:3px solid oklch(0.76 0.15 285);outline-offset:2px}</style>
<nav class="testus" aria-label="Test Us"><a class="brand" href="https://janussanders.github.io/bamm-installers/learn/">B.A.M.M<em>!</em></a><strong>Test Us:</strong><a href="https://janussanders.github.io/bamm-installers/learn/the-bridge/">Interactive</a><a href="https://janussanders.github.io/bamm-installers/learn/the-bridge-practice/">Practice Room</a><a href="https://janussanders.github.io/bamm-installers/learn/the-bridge/The_Bridge_white_paper.pdf" target="_blank" rel="noopener">White paper</a><a href="https://janussanders.github.io/bamm-installers/learn/the-bridge/The_Bridge_academic_preprint.pdf" target="_blank" rel="noopener">Academic paper</a><a href="https://doi.org/10.5281/zenodo.25022701" target="_blank" rel="noopener">DOI</a></nav>
<main><h1>B.A.M.M<em>!</em> Learn</h1><p class="lead">Short tutorials with example numbers. Try them right here.</p>
${tracks.map(section).join('') || '<p>New tutorials are on the way.</p>'}
<p><a class="store" href="https://store.bammservice.com/?utm_source=learn-index&amp;utm_medium=learn" target="_top">Visit the B.A.M.M! store →</a></p>
</main></body></html>
`);
console.log(`learn index: ${items.length} published`);
