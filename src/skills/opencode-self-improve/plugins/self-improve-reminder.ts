import { type Plugin } from "@opencode-ai/plugin"

const ERROR_REMINDER = `⚠️ Bash 命令返回了非零退出码。请停下来检查这个错误，判断是否值得记录到 learnings。
💡 如需记录此错误，执行 /session-learn`
const RECALL_REMINDER = `💡 如问题反复出现，先查已有经验：node .opencode/skills/opencode-self-improve/scripts/learnings.mjs recall --task "<问题描述>" --brief`
const INTERRUPT_REMINDER = `⚠️ 上一轮被用户打断——当前方向可能有问题。停下来确认理解是否正确、是否忽略了已有经验。
💡 先查已有经验：node .opencode/skills/opencode-self-improve/scripts/learnings.mjs recall --task "<当前问题>" --brief`

let lastReminderAt = 0
let consecutiveFailures = 0
let abortedDetected = false
const MIN_INTERVAL_MS = 60_000
const RECALL_THRESHOLD = 2

export const SelfImproveReminder: Plugin = async () => {
  return {
    "tool.execute.after": async (input, output) => {
      const out = output as Record<string, unknown>
      const meta = out.metadata as Record<string, unknown> | undefined
      const text = (out.output as string) || ""

      // Detect Esc tool abort: opencode appends <metadata>User aborted the command</metadata>
      if (text.includes("User aborted the command") || meta?.interrupted === true) {
        abortedDetected = true
        return
      }

      // Show interrupt reminder on next tool output
      if (abortedDetected && Date.now() - lastReminderAt >= MIN_INTERVAL_MS) {
        out.output = text + "\n\n" + INTERRUPT_REMINDER
        abortedDetected = false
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
        ? ERROR_REMINDER + "\n\n" + RECALL_REMINDER
        : ERROR_REMINDER
      out.output = text + "\n\n" + suffix
    },

    "experimental.chat.messages.transform": async (input, output) => {
      // Detect ANY kind of user interruption:
      // - Tool abort: <metadata>User aborted the command</metadata>
      // - Plan→build: "plan to build"
      // - Thinking abort: assistant message has AbortedError (TUI shows "interrupted")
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
