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
const tracks = [['buy', 'Is BAMM for me?'], ['setup', 'Get BAMM running'], ['use', 'Your first wins']];
const section = ([t, h]) => {
  const list = items.filter((a) => a.track === t);
  if (!list.length) return '';
  return `<h2>${h}</h2><ul>${list.map((a) => `<li><a href="./${esc(a.id)}/">${esc(a.title)}</a><br><span>${esc(a.summary)}</span></li>`).join('')}</ul>`;
};
writeFileSync(join(learn, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'none'">
<title>BAMM Learn</title>
<style>body{margin:0;background:#0e1116;color:#e8edf2;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
main{max-width:720px;margin:0 auto;padding:32px 20px}a{color:#ffd166}ul{list-style:none;padding:0}li{padding:12px 0;border-top:1px solid #262d36}span{color:#9aa6b2;font-size:14px}</style>
</head><body><main><h1>BAMM Learn</h1><p>Short tutorials with example numbers. Try them right here.</p>
${tracks.map(section).join('') || '<p>New tutorials are on the way.</p>'}
<p><a href="https://store.bammservice.com/?utm_source=learn-index&amp;utm_medium=learn" target="_top">Visit the BAMM store →</a></p>
</main></body></html>
`);
console.log(`learn index: ${items.length} published`);
