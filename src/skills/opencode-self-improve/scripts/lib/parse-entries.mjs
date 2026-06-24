const ENTRY_RE = /^## \[(LRN-\d{8}-\d{3})\]\s*(.+)$/gm;
const FIELD_RES = {
  patternKey: /^(?:\*\*Pattern-Key\*\*|- Pattern-Key):\s*(.+)$/m,
  recurrence: /^(?:\*\*Recurrence-Count\*\*|- Recurrence-Count):\s*(\d+)$/m,
  priority: /^(?:\*\*Priority\*\*|- Priority):\s*(.+)$/m,
  status: /^(?:\*\*Status\*\*|- Status):\s*(.+)$/m,
  scope: /^(?:\*\*Scope\*\*|- Scope):\s*(.+)$/m,
  logged: /^(?:\*\*Logged\*\*|- Logged):\s*(\d{4}-\d{2}-\d{2})/m,
  handled: /^(?:\*\*Handled\*\*|- Handled):\s*(.+)$/m,
  relatedFiles: /^- Related Files:\s*(.+)$/m,
  source: /^(?:\*\*Source\*\*|- Source):\s*(.+)$/m,
};
const DETAILS_RE = /^### Details\n\n([\s\S]*?)\n\n(?:###|$)/m;
const SUGGESTED_ACTION_RE = /^### Suggested Action\n\n([\s\S]*?)\n\n(?:###|$)/m;

export function parseEntries(content) {
  const entries = [];
  let match;
  ENTRY_RE.lastIndex = 0;
  while ((match = ENTRY_RE.exec(content)) !== null) {
    const id = match[1];
    const title = match[2].trim();
    const start = match.index;
    const nextIdx = content.indexOf('\n## [', start + match[0].length);
    const end = nextIdx > start ? nextIdx : content.length;
    const block = content.slice(start, end);

    const get = (re) => { const m = block.match(re); return m ? m[1].trim() : null; };

    const recRaw = get(FIELD_RES.recurrence);
    entries.push({
      id,
      title,
      block,
      start,
      end,
      patternKey: get(FIELD_RES.patternKey),
      recurrence: recRaw ? parseInt(recRaw, 10) : 0,
      priority: (get(FIELD_RES.priority) || 'medium').toLowerCase(),
      status: (get(FIELD_RES.status) || 'new').toLowerCase(),
      scope: get(FIELD_RES.scope) ? get(FIELD_RES.scope).toLowerCase() : null,
      logged: get(FIELD_RES.logged),
      handled: (get(FIELD_RES.handled) || 'pending').toLowerCase(),
      relatedFiles: get(FIELD_RES.relatedFiles),
      source: get(FIELD_RES.source),
      details: get(DETAILS_RE),
      suggestedAction: get(SUGGESTED_ACTION_RE),
    });
  }
  return entries;
}
