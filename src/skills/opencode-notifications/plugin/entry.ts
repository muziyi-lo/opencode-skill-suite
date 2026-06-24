import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import type { TuiPluginModule } from "@opencode-ai/plugin/tui"

import { MAX_NOTIFICATIONS, PLUGIN_ID, POLL_INTERVAL_MS, TRIGGER_FILE } from "./constants"
import type { ViewNode } from "./element-helpers"
import { buildViewNodes } from "./render-view"
import type { NotificationRow } from "./state-types"

const module: TuiPluginModule = {
  id: PLUGIN_ID,
  tui: async (api) => {
    const opentui = await import("@opentui/solid").catch(() => null)
    if (!opentui) return
    const solid = await import("solid-js").catch(() => null)
    if (!solid) return

    const triggerPath = join(api.state.path.directory, ".opencode", ".tmp", TRIGGER_FILE)
    const [items, setItems] = solid.createSignal<NotificationRow[]>([])

    function poll(): void {
      try {
        if (!existsSync(triggerPath)) return
        const raw = readFileSync(triggerPath, "utf-8").trim()
        if (!raw) return

        const entries = JSON.parse(raw) as ({ kind: string; title: string } | { _clear: boolean })[]
        writeFileSync(triggerPath, "", "utf-8")

        // Empty array clears all notifications
        if (Array.isArray(entries) && entries.length === 0) {
          setItems([])
          return
        }

        const notifs = entries.filter((e): e is { kind: string; title: string } => "kind" in e)
        const fresh: NotificationRow[] = notifs.map((e) => ({
          id: `${PLUGIN_ID}:${Date.now()}`,
          sessionId: "system",
          kind: e.kind as NotificationRow["kind"],
          title: e.title,
          timestamp: Date.now(),
          acknowledged: false,
        }))

        setItems((prev) => [...fresh, ...prev].slice(0, MAX_NOTIFICATIONS))
      } catch { /* ignore */ }
    }

    setInterval(poll, POLL_INTERVAL_MS)

    api.slots.register({
      order: 950,
      slots: {
        sidebar_content: () => {
          const data = items()
          const nodes = buildViewNodes(
            data.length > 0 ? { kind: "list", notifications: data } : { kind: "none" },
            api.theme.current,
          )
          return materialize(nodes, opentui)
        },
      },
    })
  },
}

function materialize(nodes: readonly ViewNode[], tui: any): unknown {
  const root = tui.createElement("box")
  tui.setProp(root, "flexDirection", "column")
  for (const node of nodes) {
    tui.insert(root, materializeNode(node, tui))
  }
  return root
}

function materializeNode(node: ViewNode, tui: any): unknown {
  const element = tui.createElement(node.kind)
  for (const [name, value] of Object.entries(node.props)) {
    tui.setProp(element, name, value)
  }
  if (node.kind === "text") {
    tui.insert(element, node.text ?? "")
  }
  for (const child of node.children ?? []) {
    tui.insert(element, materializeNode(child, tui))
  }
  return element
}

export default module
