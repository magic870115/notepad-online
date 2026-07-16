import type { Reminder } from '@prisma/client'

/**
 * 提醒触发出口(P7 预留)。
 *
 * 本期不做后台定时调度,仅保留统一触发入口:
 * - 若配置了 webhookUrl,则 POST 一个通知负载;
 * - 否则视为「仅前端展示」的提醒,no-op。
 *
 * 后续接入方案:独立常驻进程(参考 src/collab-server.js)按 cron 扫描到期规则,
 * 逐条调用本函数完成实际推送。
 */
export async function triggerReminder(
  reminder: Pick<Reminder, 'id' | 'title' | 'cronExpr' | 'webhookUrl' | 'ownerId'>,
  firedAt: Date = new Date()
): Promise<{ delivered: boolean; status?: number; error?: string }> {
  if (!reminder.webhookUrl) {
    console.log(`[reminder] "${reminder.title}" fired at ${firedAt.toISOString()} (无 webhook, 跳过推送)`)
    return { delivered: false }
  }

  try {
    const res = await fetch(reminder.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'reminder',
        id: reminder.id,
        title: reminder.title,
        cronExpr: reminder.cronExpr,
        firedAt: firedAt.toISOString(),
      }),
    })
    return { delivered: res.ok, status: res.status }
  } catch (e) {
    return { delivered: false, error: e instanceof Error ? e.message : String(e) }
  }
}
