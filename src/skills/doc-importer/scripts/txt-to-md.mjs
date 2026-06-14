import { readFileSync, writeFileSync, accessSync, constants } from 'node:fs';
import { dirname, extname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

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

const ENCODINGS = ['utf-8', 'utf-16le', 'gbk', 'shift-jis', 'euc-jp', 'euc-kr', 'big5'];

function detectEncoding(buf) {
  if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) return 'utf-8';
  if (buf[0] === 0xFF && buf[1] === 0xFE) return 'utf-16le';
  if (buf[0] === 0xFE && buf[1] === 0xFF) return 'utf-16be';
  if (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0xFE && buf[3] === 0xFF) return 'utf-32be';
  if (buf[0] === 0xFF && buf[1] === 0xFE && buf[2] === 0x00 && buf[3] === 0x00) return 'utf-32le';
  return null;
}

function tryDecode(buf) {
  const bomEncoding = detectEncoding(buf);
  if (bomEncoding) {
    try {
      const decoder = new TextDecoder(bomEncoding, { fatal: true });
      return { text: decoder.decode(buf), encoding: bomEncoding };
    } catch { }
  }

  for (const enc of ENCODINGS) {
    try {
      const decoder = new TextDecoder(enc, { fatal: true });
      const text = decoder.decode(buf);
      if (text.includes('\uFFFD')) continue;
      return { text, encoding: enc };
    } catch { }
  }

  throw new Error('Unable to decode file: no suitable encoding found');
}

function splitParagraphs(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const paragraphs = [];
  let current = [];

  for (const line of lines) {
    if (line.trim() === '') {
      if (current.length > 0) {
        paragraphs.push(current.join('\n'));
        current = [];
      }
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) paragraphs.push(current.join('\n'));

  return paragraphs;
}

function formatMarkdown(paragraphs, title) {
  const parts = [`# ${title}`, ''];
  let paraNum = 0;
  for (const p of paragraphs) {
    const trimmed = p.trim();
    if (trimmed.length === 0) continue;
    paraNum++;

    const lines = trimmed.split('\n').filter(l => l.trim());

    if (lines.length <= 1 && trimmed.length < 200) {
      parts.push(trimmed);
      parts.push('');
    } else {
      parts.push(`## 段落 ${paraNum}`);
      parts.push('');
      parts.push(trimmed);
      parts.push('');
    }
  }

  return parts.join('\n');
}

function usage() {
  console.log(`Usage:
  node txt-to-md.mjs <input.txt> [output.md]     # File to file
  node txt-to-md.mjs --stdin [title]              # Read stdin, write stdout`);
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) return usage();

  if (args[0] === '--stdin') {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    const buf = Buffer.concat(chunks);
    const title = args[1] || 'untitled';
    const { text } = tryDecode(buf);
    const paragraphs = splitParagraphs(text);
    const md = formatMarkdown(paragraphs, title);
    process.stdout.write(md);
    return;
  }

  const inputPath = safeReadPath(args[0]);
  const outputPath = args[1] ? safeWritePath(args[1]) : null;
  const buf = readFileSync(inputPath);
  const title = basename(inputPath, extname(inputPath));

  const SIZE_LIMIT = 50 * 1024;
  if (buf.length > SIZE_LIMIT && !outputPath) {
    console.error(`Warning: file is ${(buf.length / 1024).toFixed(0)}KB, truncating to ${SIZE_LIMIT / 1024}KB for stdout preview`);
  }

  const { text, encoding } = tryDecode(buf);
  const paragraphs = splitParagraphs(text);

  let md;
  if (buf.length > SIZE_LIMIT && !outputPath) {
    const previewBuf = buf.subarray(0, SIZE_LIMIT);
    const { text: previewText } = tryDecode(previewBuf);
    const previewParagraphs = splitParagraphs(previewText);
    md = formatMarkdown(previewParagraphs, title) +
      `\n\n> **截断提示**：文件共 ${(buf.length / 1024).toFixed(0)}KB，仅展示前 ${SIZE_LIMIT / 1024}KB。指定输出路径可获取完整转换结果。\n`;
  } else {
    md = formatMarkdown(paragraphs, title);
  }

  if (outputPath) {
    writeFileSync(outputPath, md, 'utf-8');
    console.log(`Written: ${outputPath} (${md.length} chars, encoding: ${encoding}, paragraphs: ${paragraphs.length})`);
  } else {
    console.log(md);
  }
}

main().catch(err => { console.error(err.message); process.exit(1); });
