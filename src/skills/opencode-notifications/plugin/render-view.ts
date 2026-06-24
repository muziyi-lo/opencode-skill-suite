import { LABEL_MAX } from "./constants"
import { box, text } from "./element-helpers"
import type { ViewNode } from "./element-helpers"
import type { NotificationRow, NotificationsState } from "./state-types"

type ThemeLike = {
  readonly error?: unknown
  readonly text?: unknown
  readonly textMuted?: unknown
  readonly success?: unknown
  readonly info?: unknown
  readonly accent?: unknown
  readonly borderSubtle?: unknown
}

const KIND_ICON: Record<string, string> = {
  completed: "\u2705",
  error: "\u274C",
  question: "\uD83D\uDCAC",
  permission: "\uD83D\uDD11",
  running: "\u23F3",
  info: "",
}

export function buildViewNodes(state: NotificationsState, theme: ThemeLike): ViewNode[] {
  switch (state.kind) {
    case "none":
      return [section("Notifications", theme, [text({ fg: theme.textMuted }, "No notifications yet")])]
    case "list":
      return state.notifications.length === 0
        ? [section("Notifications", theme, [text({ fg: theme.textMuted }, "No notifications yet")])]
        : [
            box({ flexDirection: "column", gap: 1 }, [
              section("Notifications", theme, state.notifications.map((n) => notificationNode(n, theme))),
            ]),
          ]
    default:
      return []
  }
}

function notificationNode(n: NotificationRow, theme: ThemeLike): ViewNode {
  const icon = KIND_ICON[n.kind] ?? "\u2753"
  const time = n.kind === "info" ? "" : " " + formatTime(n.timestamp)
  const fg = n.kind === "error" ? theme.error : n.kind === "question" ? theme.accent : theme.text
  return text({ fg }, icon ? `${icon} ${truncate(n.title)}${time}` : truncate(n.title))
}

function section(title: string, theme: ThemeLike, children: readonly ViewNode[]): ViewNode {
  return box({ borderStyle: "single", borderColor: theme.borderSubtle, flexDirection: "column", padding: 1 }, [
    text({ fg: theme.info }, title),
    ...children,
  ])
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

function truncate(value: string): string {
  return value.length <= LABEL_MAX ? value : `${value.slice(0, LABEL_MAX - 3)}...`
}
