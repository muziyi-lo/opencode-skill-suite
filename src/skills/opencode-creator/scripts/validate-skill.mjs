import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename, resolve } from 'node:path';

function readFile(fp) {
  try { return readFileSync(fp, 'utf-8'); } catch { return null; }
}

function parseFrontmatter(text) {
  text = text.replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split('\n')) {
    const sep = line.indexOf(':');
    if (sep === -1) continue;
    fm[line.slice(0, sep).trim()] = line.slice(sep + 1).trim();
  }
  return fm;
}

const RULES = [];

function rule(id, severity, topic, name, check) {
  RULES.push({ id, severity, topic, name, check });
}

rule('STRUCT-001', 'error', 'structure', 'SKILL.md 存在且大写正确',
  dir => {
    const fp = join(dir, 'SKILL.md');
    if (!existsSync(fp)) return '缺失 SKILL.md';
    const actual = readdirSync(dir).find(f => f.toLowerCase() === 'skill.md');
    if (actual && actual !== 'SKILL.md') return `文件名 "${actual}" 必须全大写为 SKILL.md（跨平台兼容）`;
    return null;
  });
rule('STRUCT-002', 'error', 'structure', '_meta.json 存在',
  dir => existsSync(join(dir, '_meta.json')) ? null : '缺失 _meta.json');
rule('STRUCT-003', 'warning', 'structure', 'scripts/ 存在（有外部依赖时必需）',
  dir => {
    const hasPkg = existsSync(join(dir, 'scripts', 'package.json'));
    const hasScripts = existsSync(join(dir, 'scripts'));
    if (hasPkg && !hasScripts) return '有 package.json 但无 scripts/ 目录';
    return null;
  });
rule('STRUCT-004', 'info', 'structure', 'commands/ 存在',
  dir => {
    const cmdDir = join(dir, 'commands');
    if (!existsSync(cmdDir)) return null;
    const files = readdirSync(cmdDir).filter(f => f.endsWith('.md'));
    if (files.length === 0) return 'commands/ 目录为空';
    return null;
  });
rule('CMD-001', 'info', 'commands', '命令文件含 description frontmatter',
  dir => {
    const cmdDir = join(dir, 'commands');
    if (!existsSync(cmdDir)) return null;
    const files = readdirSync(cmdDir).filter(f => f.endsWith('.md'));
    const missing = files.filter(f => {
      const text = readFile(join(cmdDir, f));
      if (!text) return true;
      const fm = parseFrontmatter(text);
      return !fm || !fm.description;
    });
    if (missing.length === files.length) return `所有命令文件缺 description`;
    if (missing.length > 0) return `缺 description: ${missing.join(', ')}`;
    return null;
  });
rule('CMD-002', 'warning', 'commands', 'SKILL.md 引用的命令在 commands/ 中存在',
  dir => {
    const skillText = readFile(join(dir, 'SKILL.md'));
    if (!skillText) return null;
    const cmdDir = join(dir, 'commands');
    if (!existsSync(cmdDir)) return null;
    const cmdFiles = new Set(readdirSync(cmdDir).filter(f => f.endsWith('.md')).map(f => f.replace(/\.md$/, '')));
    // Read skill aliases from _meta.json (slash triggers that aren't command files)
    const metaText = readFile(join(dir, '_meta.json'));
    let aliases = [];
    if (metaText) {
      try { const meta = JSON.parse(metaText); aliases = meta.aliases || []; } catch {}
    }
    const validRefs = new Set([...cmdFiles, ...aliases]);
    // Match /command-name in backtick or quote context (not URLs, not paths)
    const refs = new Set();
    const re = /[`"']\/([a-z][a-z0-9-]*[a-z0-9])[`"']/g;
    let m;
    while ((m = re.exec(skillText)) !== null) refs.add(m[1]);
    const missing = [...refs].filter(ref => !validRefs.has(ref));
    if (missing.length === 0) return null;
    return `SKILL.md 引用了不存在的命令: ${missing.join(', ')}` + (aliases.length ? `（_meta.json 中已声明别名: ${aliases.join(', ')}）` : '');
  });
rule('STRUCT-005', 'info', 'structure', 'references/ 存在',
  dir => existsSync(join(dir, 'references')) ? null : '无 references/ 目录（可选）');

rule('FM-001', 'error', 'frontmatter', 'SKILL.md frontmatter 可解析',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null; // covered by STRUCT-001
    return parseFrontmatter(text) ? null : 'SKILL.md 缺少或无效的 frontmatter';
  });
rule('FM-002', 'error', 'frontmatter', 'SKILL.md 含 name 字段',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm) return null;
    return fm.name ? null : 'frontmatter 缺少 name';
  });
rule('NAME-001', 'warning', 'frontmatter', 'name 符合上游格式 ^[a-z0-9]+(-[a-z0-9]+)*$，1-64 字符',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm || !fm.name) return null;
    const n = String(fm.name);
    if (n.length > 64) return `name 长度 ${n.length} > 64 字符上限（上游规范）`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)) return `name "${n}" 不符上游格式（须 kebab-case 小写字母数字连字符）`;
    return null;
  });
rule('FM-003', 'error', 'frontmatter', '[开发工作流] SKILL.md 含 slug 字段（packager/installer 要求）',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm) return null;
    return fm.slug ? null : 'frontmatter 缺少 slug（packager 打包和 installer 安装需要；slug/version 是 creator 体系约定，非上游 opencode 标准字段）';
  });
rule('FM-004', 'error', 'frontmatter', '[开发工作流] SKILL.md 含 version 字段（packager/installer 要求）',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm) return null;
    return fm.version ? null : 'frontmatter 缺少 version（packager 打包和 installer 版本对比需要；slug/version 是 creator 体系约定，非上游 opencode 标准字段）';
  });
rule('FM-005', 'warning', 'frontmatter', '[开发工作流] version 格式为 semver',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm || !fm.version) return null;
    return /^\d+\.\d+\.\d+$/.test(fm.version) ? null : `version "${fm.version}" 不是 semver 格式 (x.y.z)`;
  });
rule('FM-006', 'info', 'frontmatter', '[V2] slash 字段控制是否注册为斜杠命令',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm) return null;
    if (fm.slash !== undefined) return `已声明 slash: ${fm.slash}（V2 技能将控制是否注册为斜杠命令）`;
    return null; // optional, silent when absent
  });

rule('META-001', 'error', 'meta', '[开发工作流] _meta.json 可解析（packager/installer 需要）',
  dir => {
    try {
      JSON.parse(readFileSync(join(dir, '_meta.json'), 'utf-8'));
      return null;
    } catch { return '_meta.json JSON 解析失败（packager 打包和 installer 版本对比需要）'; }
  });
rule('META-002', 'error', 'meta', '[开发工作流] slug 一致: _meta.json vs SKILL.md',
  dir => {
    const meta = JSON.parse(readFileSync(join(dir, '_meta.json'), 'utf-8'));
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm) return null;
    return String(meta.slug) === String(fm.slug) ? null : `_meta.json slug="${meta.slug}" vs SKILL.md slug="${fm.slug}"（installer 安装时用 slug 命名目录）`;
  });
rule('META-003', 'error', 'meta', '[开发工作流] version 一致: _meta.json vs SKILL.md',
  dir => {
    const meta = JSON.parse(readFileSync(join(dir, '_meta.json'), 'utf-8'));
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm) return null;
    return String(meta.version) === String(fm.version) ? null : `_meta.json v${meta.version} vs SKILL.md v${fm.version}（installer 版本对比依赖一致）`;
  });

rule('META-004', 'warning', 'meta', 'excludeFiles 声明的文件存在',
  dir => {
    const meta = JSON.parse(readFileSync(join(dir, '_meta.json'), 'utf-8'));
    if (!meta.excludeFiles || !Array.isArray(meta.excludeFiles)) return null;
    if (meta.excludeFiles.length === 0) return null;
    const missing = meta.excludeFiles.filter(f => !existsSync(join(dir, f)));
    if (missing.length === 0) return null;
    return `excludeFiles 声明的文件不存在: ${missing.join(', ')}`;
  });

rule('META-005', 'warning', 'meta', '运行时配置文件已声明 excludeFiles',
  dir => {
    const meta = JSON.parse(readFileSync(join(dir, '_meta.json'), 'utf-8'));
    const KNOWN = new Set(['_meta.json', 'package.json']);
    const declared = new Set(meta.excludeFiles || []);
    const configFiles = readdirSync(dir).filter(f =>
      f.endsWith('.json') && !KNOWN.has(f) && statSync(join(dir, f)).isFile()
    );
    if (configFiles.length === 0) return null;
    const missing = configFiles.filter(f => !declared.has(f));
    if (missing.length === 0) return null;
    return `运行时配置文件未在 excludeFiles 中声明: ${missing.join(', ')}`;
  });

rule('DIR-001', 'warning', 'naming', '[开发工作流] 目录名匹配 slug（installer 命名依赖）',
  dir => {
    const dirName = basename(resolve(dir));
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm || !fm.slug) return null;
    return dirName === String(fm.slug) ? null : `目录名 "${dirName}" ≠ slug "${fm.slug}"（installer 用 slug 命名安装目录）`;
  });

const CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf]/;

rule('DESC-001', 'warning', 'description', 'description 30-50 字(中文)或 15-25 词(英文)',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm || !fm.description) return null;
    const desc = fm.description;
    const cjkChars = [...desc].filter(c => CJK_RE.test(c)).length;
    const isChinese = cjkChars / [...desc].length > 0.3;
    if (isChinese) {
      const len = [...desc].length;
      if (len > 50) return `中文 description ${len} 字，建议 ≤50 字`;
      if (len < 30) return `中文 description ${len} 字，建议 ≥30 字`;
    } else {
      const words = desc.trim().split(/\s+/).length;
      if (words > 25) return `英文 description ${words} 词，建议 ≤25 词`;
      if (words < 15) return `英文 description ${words} 词，建议 ≥15 词`;
    }
    return null;
  });
rule('DESC-002', 'warning', 'description', 'description 不含禁止前缀',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm || !fm.description) return null;
    if (/^当.*?时/.test(fm.description)) return 'description 以"当…时"开头，应移除';
    if (/^如果/.test(fm.description)) return 'description 以"如果"开头，应移除';
    return null;
  });
rule('DESC-003', 'info', 'description', 'description 含行为约束（如适用）',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm || !fm.description) return null;
    return null; // advisory only
  });
rule('DESC-004', 'warning', 'description', 'description ≤1024 字符（上游硬上限）',
  dir => {
    const text = readFile(join(dir, 'SKILL.md'));
    if (!text) return null;
    const fm = parseFrontmatter(text);
    if (!fm || !fm.description) return null;
    const len = fm.description.length;
    return len > 1024 ? `description ${len} 字符超过上游 1024 上限` : null;
  });

rule('PERM-001', 'info', 'permissions', '权限白名单是否最小',
  dir => null); // advisory, needs AI judgment
rule('PERM-002', 'info', 'permissions', '只读 agent 是否 bash: deny',
  dir => null); // advisory

// ---------- Content-vs-directory cross-reference ----------

const SUBAGENT_RE = /subagent_type\s*=\s*["']([^"']+)["']/g;
const BUILTIN_AGENTS = new Set(['general', 'explore']);

rule('XREF-001', 'warning', 'cross-reference', '[审查] 引用的 agent 在 agents/ 下有对应文件',
  dir => {
    const agentDir = join(dir, 'agents');
    const mdFiles = [];
    function walk(d) {
      try {
        for (const f of readdirSync(d)) {
          const fp = join(d, f);
          if (statSync(fp).isDirectory()) walk(fp);
          else if (f.endsWith('.md')) mdFiles.push(fp);
        }
      } catch { /* skip unreadable */ }
    }
    walk(dir);

    const referenced = new Set();
    for (const fp of mdFiles) {
      const text = readFile(fp);
      if (!text) continue;
      let m;
      SUBAGENT_RE.lastIndex = 0;
      while ((m = SUBAGENT_RE.exec(text)) !== null) {
        const name = m[1];
        if (name.startsWith('<') && name.endsWith('>')) continue;
        if (BUILTIN_AGENTS.has(name)) continue;
        referenced.add(name);
      }
    }
    if (referenced.size === 0) return null;

    const existing = existsSync(agentDir) ? new Set(readdirSync(agentDir).map(f => f.replace(/\.md$/, ''))) : new Set();
    const missing = [...referenced].filter(name => !existing.has(name));
    if (missing.length === 0) return null;
    return `内容引用 agents/: ${missing.join(', ')} 但 agents/ 下无对应 .md 文件（内置 agent: general, explore 除外）`;
  });

rule('XREF-002', 'warning', 'cross-reference', '[审查] 技能文本中引用非内置 agent 但未自带',
  dir => {
    const agentDir = join(dir, 'agents');
    const AGENT_MENTION_RE = /[`'"]([a-z][a-z-]+)[`'"]\s*(?:agent|subagent|sub-agent)/gi;
    const mdFiles = [];
    function walk(d) {
      try {
        for (const f of readdirSync(d)) {
          const fp = join(d, f);
          if (statSync(fp).isDirectory()) walk(fp);
          else if (f.endsWith('.md')) mdFiles.push(fp);
        }
      } catch { /* skip unreadable */ }
    }
    walk(dir);

    const mentioned = new Set();
    for (const fp of mdFiles) {
      const text = readFile(fp);
      if (!text) continue;
      let m;
      AGENT_MENTION_RE.lastIndex = 0;
      while ((m = AGENT_MENTION_RE.exec(text)) !== null) {
        const name = m[1].toLowerCase();
        if (BUILTIN_AGENTS.has(name)) continue;
        if (name.startsWith('<') && name.endsWith('>')) continue;
        mentioned.add(name);
      }
    }
    if (mentioned.size === 0) return null;

    const existing = existsSync(agentDir) ? new Set(readdirSync(agentDir).map(f => f.replace(/\.md$/, ''))) : new Set();
    const missing = [...mentioned].filter(name => !existing.has(name));
    if (missing.length === 0) return null;
    return `文本提及非内置 agent: ${missing.join(', ')} 但 agents/ 下无对应文件。若需引用非本技能 agent，须在 _meta.json requires 中声明`;
  });

const SKILL_MENTION_RE = /[`'"](opencode-[a-z][a-z-]+)[`'"]/gi;

rule('XREF-003', 'info', 'cross-reference', '[审查] 文本引用其他技能但未声明外部依赖',
  dir => {
    const skillName = basename(dir);
    const mdFiles = [];
    function walk(d) {
      try {
        for (const f of readdirSync(d)) {
          const fp = join(d, f);
          if (statSync(fp).isDirectory()) walk(fp);
          else if (f.endsWith('.md')) mdFiles.push(fp);
        }
      } catch { /* skip unreadable */ }
    }
    walk(dir);

    const mentioned = new Set();
    for (const fp of mdFiles) {
      const text = readFile(fp);
      if (!text) continue;
      let m;
      SKILL_MENTION_RE.lastIndex = 0;
      while ((m = SKILL_MENTION_RE.exec(text)) !== null) {
        const name = m[1];
        if (name === skillName) continue;
        mentioned.add(name);
      }
    }
    if (mentioned.size === 0) return null;
    return `文本引用其他技能: ${[...mentioned].join(', ')}。若这些技能是运行时依赖，须在 _meta.json requires 中声明`;
  });

function validate(skillDir) {
  const resolved = resolve(skillDir);
  if (!existsSync(resolved)) {
    console.log(JSON.stringify({ pass: false, error: `目录不存在: ${resolved}` }, null, 2));
    process.exit(1);
  }

  const checks = [];
  for (const r of RULES) {
    try {
      const msg = r.check(resolved);
      if (msg !== null) {
        checks.push({ id: r.id, severity: r.severity, topic: r.topic, name: r.name, message: msg });
      }
    } catch (e) {
      checks.push({ id: r.id, severity: r.severity, topic: r.topic, name: r.name, message: `异常: ${e.message}` });
    }
  }

  const grouped = {};
  for (const c of checks) {
    if (!grouped[c.topic]) grouped[c.topic] = [];
    grouped[c.topic].push(c);
  }

  const errors = checks.filter(c => c.severity === 'error').length;
  const warnings = checks.filter(c => c.severity === 'warning').length;
  const infos = checks.filter(c => c.severity === 'info').length;

  const result = {
    pass: errors === 0,
    summary: { errors, warnings, infos, total: checks.length },
    checks: grouped,
  };
  console.log(JSON.stringify(result, null, 2));
}

function usage() {
  console.log(`用法:
  node validate-skill.mjs <skillDir>                    # 校验技能目录

输出：
  { pass, summary: { errors, warnings, infos, total }, checks: { topic: [...] } }

严重级别: error（阻塞） / warning（建议修复） / info（仅供参考）
`);
  process.exit(1);
}

const dir = process.argv[2];
if (!dir) usage();
validate(dir);
