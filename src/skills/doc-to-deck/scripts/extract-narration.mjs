#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';

const [htmlPath] = process.argv.slice(2);
if (!htmlPath) {
  console.error('Usage: node extract-narration.mjs <index.html>');
  process.exit(1);
}

const html = readFileSync(htmlPath, 'utf-8');
const pattern = /data-narration="([^"]*)"/g;
const slides = html.match(/<section class="slide/g);

let matches = [];
let m;
while ((m = pattern.exec(html)) !== null) {
  matches.push(m[1]);
}

const total = slides ? slides.length : matches.length;
let md = '# 配音台本\n\n';
md += `> 共 ${total} 页，每页约 15-30 秒，总时长约 ${Math.round(total * 0.4)}-${Math.round(total * 0.5)} 分钟\n\n`;

matches.forEach((text, i) => {
  md += `## 第 ${i + 1} 页\n\n${text}\n\n`;
});

const outPath = htmlPath.replace(/\.html$/, '-narration.md');
writeFileSync(outPath, md, 'utf-8');
console.log(`✅ 已输出 ${outPath} (${matches.length}/${total} 条配音)`);
