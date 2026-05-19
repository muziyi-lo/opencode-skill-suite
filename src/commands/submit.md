---
description: "向 WikiVault 知识库提交文件（从任意项目）"
---

Submit a file to the WikiVault knowledge base from any project.

## Path Detection
```
test -d "/mnt/c/VibeCoding/Documentation/WikiVault" && echo "VAULT_OK" || echo "VAULT_MISSING"
```
If `VAULT_MISSING`, ask the user for the correct path. Use that path as `{vaultPath}` in all steps below.

## Workflow
1. **Get source** — `$ARGUMENTS` is the file path. If empty, ask. Read the file content.

2. **Collect metadata** — Ask user concisely (or derive from filename/content):
   - `title` — short descriptive title
   - `description` — one-line summary
   - `tags` — comma-separated, prefer existing (`vibe-coding`, `dev-tools`, `llm-wiki`, `machine-learning`)
   - `author` — default to current user
   - `source` — project-relative path or URL context
   - `published` — date or `Unknown`

3. **Determine slug** — kebab-case, max 60 chars. If published known, prefix `YYYY-MM-DD-`. If slug exists in `{vaultPath}/raw-sources/**/*.md`, append `-2`, `-3` etc.

4. **Save raw source** — Copy the file directly, then prepend metadata (avoids wasteful full-file Write):
   - `mkdir -p "{vaultPath}/raw-sources/" && cp "$sourceFile" "{vaultPath}/raw-sources/{slug}.md"`
   - Read first 3 lines of copied file, then `edit` with a **2-line match** for safety (matching only first line risks conflicts if it appears elsewhere). Replace those lines with metadata + original content start.
   - Metadata format (standard, no template Read needed):
     ```
     ---
     title: "..."
     source: "..."
     author: "..."
     published: YYYY-MM-DD or Unknown
     created: YYYY-MM-DD
     description: "..."
     tags:
       - "tag1"
     ---
     ```
   - No need to read `raw-template.md` — format is always the same.

5. **Confirm** — Tell the user:
   - File created at `raw-sources/{slug}.md`
   - Next: run `/classify` then `/ingest` inside WikiVault to process
