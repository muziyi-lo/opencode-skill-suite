import { readFileSync, writeFileSync, accessSync, constants } from 'node:fs';
import { join, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

function safeReadPath(inputPath) {
  const resolved = resolve(inputPath);
  if (resolved.includes('..') || inputPath.startsWith('\\\\')) {
    throw new Error(`Path rejected: ${inputPath}`);
  }
  accessSync(resolved, constants.R_OK);
  return resolved;
}

function safeWritePath(outputPath) {
  const resolved = resolve(outputPath);
  if (resolved.includes('..') || outputPath.startsWith('\\\\')) {
    throw new Error(`Path rejected: ${outputPath}`);
  }
  return resolved;
}

// Turndown for docx→html→md
const TurndownService = require(join(__dirname, 'turndown.js'));
const { gfm } = require(join(__dirname, 'turndown-plugin-gfm.js'));

function htmlToMd(html) {
  const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-', emDelimiter: '*' });
  td.use(gfm);
  return td.turndown(html);
}

async function parseDocx(filePath) {
  const mammoth = require('mammoth');
  const { value } = await mammoth.convertToHtml({ path: filePath });
  return { md: htmlToMd(value), format: 'docx' };
}

async function parseXlsx(filePath) {
  const XLSX = require('xlsx');
  const wb = XLSX.readFile(filePath);
  const parts = [];
  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    if (rows.length === 0) continue;
    parts.push(`## ${name}`);
    // First row as header
    const header = rows[0].map(c => String(c ?? ''));
    const data = rows.slice(1).map(r => header.map((_, i) => String(r[i] ?? '')));
    parts.push('| ' + header.join(' | ') + ' |');
    parts.push('| ' + header.map(() => '---').join(' | ') + ' |');
    for (const row of data) parts.push('| ' + row.join(' | ') + ' |');
    parts.push('');
  }
  return { md: parts.join('\n'), format: 'xlsx' };
}

function parsePptx(filePath) {
  // PPTX is a ZIP of XML slides - extract text only
  const fflate = require('fflate');
  const buf = readFileSync(filePath);
  const unzipped = {};
  fflate.unzipSync(new Uint8Array(buf), { filter: f => f.name.startsWith('ppt/slides/slide'), onfile: (f) => { unzipped[f.name] = new TextDecoder().decode(new Uint8Array(f.buffer)); } });
  const slides = Object.keys(unzipped).sort();
  const parts = [];
  for (const name of slides) {
    const xml = unzipped[name];
    const texts = [...xml.matchAll(/<a:t[^>]*>([^<]+)<\/a:t>/g)].map(m => m[1]);
    if (texts.length === 0) continue;
    parts.push(`## ${name.replace('ppt/slides/', '').replace('.xml', '')}`);
    parts.push(texts.join('\n\n'));
    parts.push('');
  }
  return { md: parts.join('\n'), format: 'pptx' };
}

async function parsePdf(filePath) {
  const fs = require('node:fs');
  const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjsLib.getDocument({ data }).promise;
  const parts = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map(item => item.str).join(' ');
    if (text.trim()) parts.push(text);
  }
  return { md: parts.join('\n\n'), format: 'pdf' };
}

function usage() {
  console.log(`Usage: node office-to-md.mjs <input-file> [output.md]`);
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) return usage();
  const inputPath = safeReadPath(args[0]);
  const outputPath = args[1] ? safeWritePath(args[1]) : null;
  const ext = extname(args[0]).toLowerCase();

  let result;
  switch (ext) {
    case '.docx': result = await parseDocx(inputPath); break;
    case '.xlsx': result = await parseXlsx(inputPath); break;
    case '.pptx': result = parsePptx(inputPath); break;
    case '.pdf':  result = await parsePdf(inputPath); break;
    default: console.error(`Unsupported format: ${ext}`); process.exit(1);
  }

  const out = result.md;
  if (outputPath) {
    writeFileSync(outputPath, out, 'utf-8');
    console.log(`Written: ${outputPath} (${out.length} chars, ${result.format})`);
  } else {
    console.log(out);
  }
}

main().catch(err => { console.error(err.message); process.exit(1); });
