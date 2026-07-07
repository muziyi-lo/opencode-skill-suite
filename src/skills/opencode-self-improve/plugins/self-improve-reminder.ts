import { type Plugin } from "@opencode-ai/plugin"
import * as fs from "fs"
import * as path from "path"

const ERROR_REMINDER = `⚠️ Bash 命令返回了非零退出码。请停下来检查这个错误，判断是否值得记录到 learnings。
💡 如需记录此错误，执行 /session-learn`
const RECALL_REMINDER = `💡 如问题反复出现，先查已有经验：node .opencode/skills/opencode-self-improve/scripts/learnings.mjs recall --task "<问题描述>" --brief`
const INTERRUPT_REMINDER = `⚠️ 上一轮被用户打断——当前方向可能有问题。停下来确认理解是否正确、是否忽略了已有经验。
💡 先查已有经验：node .opencode/skills/opencode-self-improve/scripts/learnings.mjs recall --task "<当前问题>" --brief`

let lastReminderAt = 0
let consecutiveFailures = 0
let abortedDetected = false
let abortHistory: string[] = []
const MIN_INTERVAL_MS = 60_000
const RECALL_THRESHOLD = 2

function getRoot() {
  const cwd = process.cwd()
  // Try to find the workspace root by checking for .opencode
  if (fs.existsSync(path.join(cwd, '.opencode'))) return cwd
  // Fallback: assume we're in the right place
  return cwd
}

function getHardCasePath() {
  return path.join(getRoot(), '.opencode/.tmp/hard-case-pending.json')
}

function readHardCases(): any[] {
  const p = getHardCasePath()
  try {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf-8'))
  } catch { /* ignore */ }
  return []
}

function appendHardCases(items: any[]) {
  if (!items.length) return
  const p = getHardCasePath()
  const dir = path.dirname(p)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  const existing = readHardCases()
  const now = new Date().toISOString()
  for (const item of items) {
    const dup = existing.find(e => e.pattern === item.pattern)
    if (dup) {
      dup.recurrence = (dup.recurrence || 1) + 1
      dup.lastSeen = now
      dup.severity = dup.recurrence * Math.pow(2, -(daysBetween(dup.firstSeen, now)) / 7)
    } else {
      existing.push({ ...item, firstSeen: item.firstSeen || now, lastSeen: now, recurrence: 1 })
    }
  }
  fs.writeFileSync(p, JSON.stringify(existing, null, 2) + '\n')
}

function daysBetween(d1: string, d2: string) {
  return Math.floor((new Date(d2).getTime() - new Date(d1).getTime()) / 86400000)
}

function getSessionStatePath() {
  return path.join(getRoot(), '.opencode/learnings/session-state.json')
}

function readSessionState(): any {
  try {
    const p = getSessionStatePath()
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf-8'))
  } catch { /* ignore */ }
  return null
}

function getLockPath() {
  return path.join(getRoot(), '.opencode/.tmp/session-state.lock')
}

function acquireLock() {
  const maxRetries = 5
  for (let i = 0; i < maxRetries; i++) {
    if (!fs.existsSync(getLockPath())) {
      fs.writeFileSync(getLockPath(), String(Date.now()))
      return
    }
    const mtime = fs.statSync(getLockPath()).mtimeMs
    if (Date.now() - mtime > 30_000) {
      fs.writeFileSync(getLockPath(), String(Date.now()))
      return
    }
    if (i < maxRetries - 1) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200)
    }
  }
  // Proceed anyway after retries (best-effort)
}

function releaseLock() {
  try { if (fs.existsSync(getLockPath())) fs.unlinkSync(getLockPath()) } catch { /* ignore */ }
}

function writeSessionState(state: any) {
  try {
    acquireLock()
    const p = getSessionStatePath()
    fs.writeFileSync(p, JSON.stringify(state, null, 2) + '\n')
  } catch { /* ignore */ }
  finally { releaseLock() }
}

export const SelfImproveReminder: Plugin = async () => {
  return {
    "tool.execute.after": async (input, output) => {
      const out = output as Record<string, unknown>
      const meta = out.metadata as Record<string, unknown> | undefined
      const text = (out.output as string) || ""

      // Track skill invocations for metrics
      trackSkillInvocation(input.tool as string)

      // Detect Esc tool abort: opencode appends <metadata>User aborted the command</metadata>
      if (text.includes("User aborted the command") || meta?.interrupted === true) {
        abortedDetected = true
        const pattern = `interrupt-${(input.tool as string) || 'unknown'}`
        if (!abortHistory.includes(pattern)) abortHistory.push(pattern)
        return
      }

      // Show interrupt reminder on next tool output
      if (abortedDetected && Date.now() - lastReminderAt >= MIN_INTERVAL_MS) {
        out.output = text + "\n\n" + INTERRUPT_REMINDER + "\n<!-- inserted by self-improve-reminder -->"

        // Determine interrupt confidence
        const interruptConfidence = getInterruptConfidence()
        if (interruptConfidence >= 0.6) {
          appendHardCases([{
            type: 'interrupt-chain',
            source: 'plugin',
            pattern: abortHistory.join(', '),
            category: 'status-stuck',
            confidence: interruptConfidence,
            severity: interruptConfidence * 3,
          }])
        }

        abortedDetected = false
        abortHistory = []
        lastReminderAt = Date.now()
        return
      }

      if (input.tool !== "bash") {
        consecutiveFailures = 0
        return
      }

      if (!meta) return

      const exitCode = meta.exit
      if (typeof exitCode !== "number" || exitCode === 0) {
        consecutiveFailures = 0
        return
      }

      consecutiveFailures++

      const now = Date.now()
      if (consecutiveFailures < RECALL_THRESHOLD && now - lastReminderAt < MIN_INTERVAL_MS) return
      lastReminderAt = now

      const suffix = consecutiveFailures >= RECALL_THRESHOLD
        ? ERROR_REMINDER + "\n\n" + RECALL_REMINDER + "\n<!-- inserted by self-improve-reminder -->"
        : ERROR_REMINDER + "\n<!-- inserted by self-improve-reminder -->"
      out.output = text + "\n\n" + suffix

      // Track bash failures as potential hard cases
      appendHardCases([{
        type: 'task-failure',
        source: 'plugin',
        pattern: `bash-fail-${exitCode}`,
        category: 'record-gap',
        confidence: consecutiveFailures >= 3 ? 0.9 : (consecutiveFailures >= 2 ? 0.6 : 0.3),
        severity: consecutiveFailures * Math.pow(2, 0),
      }])
    },

    "experimental.chat.messages.transform": async (input, output) => {
      // Detect ANY kind of user interruption:
      const joined = (output.messages ?? []).flatMap(m => {
        if (Array.isArray(m.parts)) {
          return m.parts.map(p => (p as { text?: string; type?: string }).text || "")
        }
        return ""
      }).join("\n")

      if (
        joined.includes("User aborted the command") ||
        joined.includes("plan to build")
      ) {
        abortedDetected = true
      }

      // Detect thinking abort via assistant message error state
      for (const msg of output.messages ?? []) {
        const m = msg as { info?: { role?: string; error?: unknown } }
        if (m.info?.role === "assistant" && m.info?.error) {
          abortedDetected = true
        }
      }
    },
  }
}

function getInterruptConfidence(): number {
  // Level 1: just Esc, nothing else → 0.3 (don't write to buffer)
  // Level 2: Esc + bash failed in this context → 0.6
  // Level 3: Esc + bash fail + same interrupt pattern >= 2 times → 0.9
  if (abortHistory.length >= 2) return 0.9
  if (consecutiveFailures >= 1) return 0.6
  return 0.3
}

function trackSkillInvocation(tool: string) {
  try {
    const state = readSessionState()
    if (!state) return
    if (!state.skillMetrics) state.skillMetrics = {}

    // Map tool names to skill IDs
    const toolSkillMap: Record<string, string> = {
      'bash': 'record',  // bash calls often include learnings.mjs
      'read': 'recall',  // reading files is recall-adjacent
      'grep': 'recall',
      'glob': 'recall',
    }

    const skill = toolSkillMap[tool]
    if (!skill) return

    if (!state.skillMetrics[skill]) {
      state.skillMetrics[skill] = { invocations: 0, hardCases: 0, lastDesignerVersion: null }
    }
    state.skillMetrics[skill].invocations++
    writeSessionState(state)
  } catch { /* ignore */ }
}
