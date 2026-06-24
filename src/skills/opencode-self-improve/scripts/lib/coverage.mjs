import fs from 'fs';
import path from 'path';

export function scanCoveredPatternKeys(rootPath) {
  const files = [path.join(rootPath, 'AGENTS.md')];
  const skillsDir = path.join(rootPath, '.opencode/skills');
  if (fs.existsSync(skillsDir)) {
    for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const skPath = path.join(skillsDir, entry.name, 'SKILL.md');
        if (fs.existsSync(skPath)) files.push(skPath);
      }
    }
  }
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
