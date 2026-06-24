import fs from 'fs';
import path from 'path';

export function scanCoveredPatternKeys(rootPath) {
  const files = [
    path.join(rootPath, 'AGENTS.md'),
    path.join(rootPath, '.opencode/skills/opencode-self-improve/SKILL.md'),
    path.join(rootPath, '.opencode/skills/opencode-creator/SKILL.md'),
    path.join(rootPath, '.opencode/skills/opencode-skill-installer/SKILL.md'),
    path.join(rootPath, '.opencode/skills/opencode-skill-packager/SKILL.md'),
    path.join(rootPath, '.opencode/skills/scaffold/SKILL.md'),
    path.join(rootPath, '.opencode/skills/doc-importer/SKILL.md'),
    path.join(rootPath, '.opencode/skills/doc-literacy/SKILL.md'),
  ];
  const keys = new Set();
  const pkRe = /Pattern-Key:\s*(\S+)/g;
  const lrnRe = /LRN-\d{8}-\d{3}/g;
  for (const fp of files) {
    if (!fs.existsSync(fp)) continue;
    const content = fs.readFileSync(fp, 'utf-8').replace(/\r\n/g, '\n');
    let m;
    while ((m = pkRe.exec(content)) !== null) keys.add(m[1]);
    while ((m = lrnRe.exec(content)) !== null) keys.add(m[0]);
  }
  return keys;
}

export function checkCoverage(promoteEntries, coveredKeys) {
  return {
    total: promoteEntries.length,
    covered: promoteEntries.filter(e => coveredKeys.has(e.patternKey) || coveredKeys.has(e.id)).length,
    uncovered: promoteEntries.filter(e => !coveredKeys.has(e.patternKey) && !coveredKeys.has(e.id)),
  };
}
