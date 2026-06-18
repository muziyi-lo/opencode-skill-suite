import { type Plugin } from "@opencode-ai/plugin"

const ERROR_REMINDER = `⚠️ Bash 命令返回了非零退出码。请停下来检查这个错误，判断是否值得记录到 learnings。\n💡 如需记录此错误，执行 /session-learn`

let lastReminderAt = 0
const MIN_INTERVAL_MS = 60_000

export const SelfImproveReminder: Plugin = async () => {
  return {
    "tool.execute.after": async (input, output) => {
      if (input.tool !== "bash") return

      const now = Date.now()
      if (now - lastReminderAt < MIN_INTERVAL_MS) return

      const out = output as Record<string, unknown>
      const meta = out.metadata as Record<string, unknown> | undefined
      if (!meta) return

      const exitCode = meta.exit
      if (typeof exitCode !== "number" || exitCode === 0) return

      lastReminderAt = now

      const text = (out.output as string) || ""
      out.output = text + "\n\n" + ERROR_REMINDER
    },
  }
}
