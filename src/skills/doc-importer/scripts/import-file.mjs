import { readFileSync, writeFileSync, readdirSync, statSync, accessSync, constants } from 'node:fs';
import { extname, basename, dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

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

function detectEncoding(buf) {
  if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) return 'utf-8';
  if (buf[0] === 0xFF && buf[1] === 0xFE) return 'utf-16le';
  if (buf[0] === 0xFE && buf[1] === 0xFF) return 'utf-16be';
  return null;
}

function decode(buf) {
  const bom = detectEncoding(buf);
  if (bom) {
    try { return new TextDecoder(bom, { fatal: true }).decode(buf); } catch {}
  }
  for (const enc of ['utf-8', 'gbk', 'shift-jis', 'euc-jp', 'euc-kr', 'big5']) {
    try {
      const text = new TextDecoder(enc, { fatal: true }).decode(buf);
      if (!text.includes('\uFFFD')) return text;
    } catch {}
  }
  throw new Error('Unable to decode file: no suitable encoding found');
}

function stripFrontmatter(text) {
  return text.replace(/^---[\s\S]*?---\n*/, '');
}

function fileSha256(filePath) {
  const buf = readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function scanDirForMd(dirPath) {
  const files = [];
  try {
    for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
      const full = join(dirPath, entry.name);
      if (entry.isDirectory()) files.push(...scanDirForMd(full));
      else if (entry.name.endsWith('.md')) files.push(full);
    }
  } catch {}
  return files;
}

function extractSourceUrl(text) {
  const m = text.match(/^source:\s*\n\s+url:\s*(.*)$/m);
  return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : null;
}

function checkDedup(inputPath, targetDir) {
  const inputBuf = readFileSync(inputPath);
  const inputText = decode(inputBuf);
  const inputHash = crypto.createHash('sha256').update(inputBuf).digest('hex');
  const inputUrl = extractSourceUrl(inputText);

  const existing = scanDirForMd(targetDir);
  const urlMatch = [];
  const hashMatch = [];

  for (const fp of existing) {
    if (fp === resolve(inputPath)) continue;
    const content = readFileSync(fp, 'utf-8');

    // Level 1: source.url match
    if (inputUrl) {
      const existingUrl = extractSourceUrl(content);
      if (existingUrl && existingUrl === inputUrl) {
        urlMatch.push(fp);
      }
    }

    // Level 2: SHA256 body hash (ignore frontmatter differences)
    const bodyOnly = content.replace(/^---[\s\S]*?---\n*/, '');
    const bodyHash = crypto.createHash('sha256').update(bodyOnly, 'utf-8').digest('hex');
    const inputBody = inputText.replace(/^---[\s\S]*?---\n*/, '');
    const inputBodyHash = crypto.createHash('sha256').update(inputBody, 'utf-8').digest('hex');
    if (bodyHash === inputBodyHash) {
      hashMatch.push(fp);
    }
  }

  const result = { urlMatch, hashMatch };
  console.log(JSON.stringify(result, null, 2));
  return result;
}

function extractExistingMetadata(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const meta = {};
  for (const line of match[1].split('\n')) {
    const sep = line.indexOf(':');
    if (sep === -1) continue;
    meta[line.slice(0, sep).trim()] = line.slice(sep + 1).trim();
  }
  return meta;
}

function extractSummary(text, maxLen = 200) {
  const cleaned = text
    .replace(/^---[\s\S]*?---\n*/m, '')
    .replace(/^#{1,6}\s+.*$/gm, '')
    .replace(/^[*\-]\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~`]/g, '')
    .replace(/\n{2,}/g, '\n\n')
    .trim();
  const para = cleaned.split(/\n\n+/).find(p => p.replace(/\s/g, '').length > 15);
  if (!para) return '（无法提取摘要）';
  const plain = para.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length <= maxLen ? plain : plain.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
}

function suggestTags(text, title) {
  const tags = new Set();
  const lower = text.toLowerCase();
  const titleLower = title.toLowerCase();

  const keywordMap = [
    [/编程|代码|程序|开发|software|code|programming|api|sdk|cli/, 'tech'],
    [/小说|故事|叙事|fiction|novel|story|narrative/, 'fiction'],
    [/教程|指南|手册|howto|guide|tutorial|documentation/, 'documentation'],
    [/笔记|总结|心得|notes|summary|reference/, 'reference'],
    [/教程|教学|课程|course|tutorial|learning/, 'tutorial'],
    [/设计|UI|UX|界面|design|interface|wireframe/, 'design'],
    [/数据|database|sql|数据表|查询/, 'data'],
    [/api|rest|graphql|endpoint|接口/, 'api'],
    [/配置|config|settings|环境/, 'configuration'],
    [/测试|test|spec|unit|e2e/, 'testing'],
  ];

  for (const [re, tag] of keywordMap) {
    if (re.test(lower)) tags.add(tag);
  }

  if (tags.size === 0) tags.add('imported');

  return [...tags];
}

function preview(inputPath) {
  const buf = readFileSync(inputPath);
  const text = decode(buf);
  const ext = extname(inputPath).toLowerCase();
  const title = basename(inputPath, ext);
  const existingMeta = extractExistingMetadata(text);
  const body = stripFrontmatter(text);
  const words = body.split(/[\s\n]+/).filter(Boolean).length;
  const chars = body.length;

  const result = {
    title: existingMeta.title || title,
    summary: extractSummary(body),
    suggestedTags: existingMeta.tags
      ? existingMeta.tags.split(/[,\s]+/).filter(Boolean)
      : suggestTags(body, title),
    wordCount: words,
    charCount: chars,
    hasExistingFrontmatter: !!existingMeta.title,
    existingUuid: existingMeta.uuid || null,
  };

  console.log(JSON.stringify(result, null, 2));
}

function commit(inputPath, outputPath, opts) {
  const buf = readFileSync(inputPath);
  const text = decode(buf);
  const ext = extname(inputPath).toLowerCase();
  const title = opts.title || basename(inputPath, ext);
  const body = stripFrontmatter(text);
  const uuid = crypto.randomUUID();
  const today = new Date().toISOString().slice(0, 10);

  const fm = [
    '---',
    `uuid: ${uuid}`,
    `title: ${title}`,
    `description: ${opts.description || ''}`,
    `created: ${today}`,
    `tags: [${(opts.tags || []).join(', ')}]`,
    `links: []`,
    `source:`,
    `  url: ''`,
    `  fetchedAt: ${new Date().toISOString()}`,
    '---',
    '',
  ].join('\n');

  writeFileSync(outputPath, fm + body.trimStart() + '\n', 'utf-8');
  console.log(JSON.stringify({ uuid, title, output: outputPath, chars: body.length }));
}

function usage() {
  console.log(`用法:
  node import-file.mjs --preview <input>                           # 预览（只输出 JSON）
  node import-file.mjs --commit <input> <output> [options]         # 导入写入
  node import-file.mjs --check-dedup <input> <targetDir>           # 去重检测

选项 (--commit):
  --title <t>       标题（默认：文件名去扩展名）
  --description <d> 描述
  --tags <a,b,c>    标签（逗号分隔）
  `);
  process.exit(1);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length < 2) return usage();

  const mode = args[0];
  const inputPath = safeReadPath(args[1]);

  if (mode === '--preview') {
    preview(inputPath);
    return;
  }

  if (mode === '--check-dedup') {
    const targetDir = args[2];
    if (!targetDir) return usage();
    checkDedup(inputPath, targetDir);
    return;
  }

  if (mode === '--commit') {
    const outputPath = safeWritePath(args[2]);
    if (!outputPath) return usage();

    const opts = { title: null, description: '', tags: [] };
    for (let i = 3; i < args.length; i++) {
      if (args[i] === '--title') opts.title = args[++i];
      else if (args[i] === '--description') opts.description = args[++i];
      else if (args[i] === '--tags') opts.tags = (args[++i] || '').split(',').map(s => s.trim()).filter(Boolean);
    }

    commit(inputPath, outputPath, opts);
    return;
  }

  usage();
}

main();
