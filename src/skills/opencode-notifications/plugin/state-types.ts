export type NotificationKind = "completed" | "error" | "question" | "permission" | "running" | "info"

export type NotificationRow = {
  readonly id: string
  readonly sessionId: string
  readonly kind: NotificationKind
  readonly title: string
  readonly timestamp: number
  readonly acknowledged: boolean
}

export type NotificationsState =
  | { readonly kind: "none" }
  | { readonly kind: "list"; readonly notifications: readonly NotificationRow[] }

export function assertNever(value: never): never {
  throw new Error(`Unexpected variant: ${JSON.stringify(value)}`)
}
