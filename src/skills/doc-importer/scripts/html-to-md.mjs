import { readFileSync, writeFileSync, accessSync, constants } from 'node:fs';
import { join, dirname, resolve, normalize } from 'node:path';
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

function safeUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('Invalid protocol');
    const host = u.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' ||
        host.startsWith('10.') || host.startsWith('172.16.') || host.startsWith('192.168.') ||
        host.startsWith('169.254.') || host === '0.0.0.0') {
      throw new Error(`URL rejected (private/reserved IP): ${host}`);
    }
    return u.toString();
  } catch (e) {
    if (e.message.startsWith('URL rejected') || e.message.startsWith('Invalid protocol')) throw e;
    throw new Error(`Invalid URL: ${url}`);
  }
}

// Turndown is a CommonJS module
const TurndownService = require(join(__dirname, 'turndown.js'));
const { gfm } = require(join(__dirname, 'turndown-plugin-gfm.js'));

function convert(html, opts = {}) {
  const turndownService = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
    emDelimiter: '*',
    ...opts,
  });
  turndownService.use(gfm);
  return turndownService.turndown(html);
}

function usage() {
  console.log(`Usage:
  node html-to-md.mjs <input.html> [output.md]     # File to file
  node html-to-md.mjs --stdin                        # Read stdin, write stdout
  node html-to-md.mjs --url <url> [output.md]        # Fetch URL + Readability + convert`);
  process.exit(1);
}

async function convertUrl(url) {
  const safe = safeUrl(url);
  const resp = await fetch(safe, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const html = await resp.text();
  const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || url;
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  const main = body.match(/<article[\s\S]*?<\/article>/i)?.[0] || body.match(/<main[\s\S]*?<\/main>/i)?.[0] || body.match(/<body[\s\S]*?<\/body>/i)?.[0] || body;
  const md = convert(main);
  return { title, md };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) return usage();

  if (args[0] === '--stdin') {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    const html = Buffer.concat(chunks).toString('utf-8');
    process.stdout.write(convert(html));
    return;
  }

  if (args[0] === '--url') {
    const url = args[1];
    const outputPath = args[2] ? safeWritePath(args[2]) : null;
    if (!url) return usage();
    const { title, md } = await convertUrl(url);
    if (outputPath) {
      writeFileSync(outputPath, md, 'utf-8');
      console.log(`Written: ${outputPath} (${md.length} chars, title: ${title})`);
    } else {
      console.log(md);
    }
    return;
  }

  const inputPath = safeReadPath(args[0]);
  const outputPath = args[1] ? safeWritePath(args[1]) : null;
  const html = readFileSync(inputPath, 'utf-8');
  const md = convert(html);

  if (outputPath) {
    writeFileSync(outputPath, md, 'utf-8');
    console.log(`Written: ${outputPath} (${md.length} chars)`);
  } else {
    console.log(md);
  }
}

main().catch(err => { console.error(err.message); process.exit(1); });
