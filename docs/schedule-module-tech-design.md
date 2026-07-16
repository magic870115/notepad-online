# 日程管理模块 — 技术方案

> 状态:待评审 · 更新:2026-07-16 · 配套需求:[schedule-module-prd.md](./schedule-module-prd.md)

## 1. 技术栈对齐(现有项目)

| 领域 | 现状 | 本模块沿用 |
|------|------|------------|
| 框架 | Next.js 16 App Router(定制版,写代码前查 `node_modules/next/dist/docs/`) | 是 |
| ORM | Prisma 7 + `@prisma/adapter-mariadb` | 是 |
| 鉴权 | Clerk(`auth()` from `@clerk/nextjs/server`) | 是 |
| DB | 开发 MySQL(表名区分大小写,**小写**)/ 生产 TiDB(不区分) | 新表统一 `@@map` 小写 |
| 样式 | Tailwind v4 + `nd-*` OKLCH 色板 + 暗色/多主题 | 是 |
| 路径别名 | `@/` → `src/` | 是 |

## 2. 目录与路由结构

沿用笔记模块「单页 Shell + 内部视图切换」的组织方式,新增独立路由段 `/schedule`:

```
src/app/schedule/
  page.tsx                     # 客户端 Shell,承载视图切换 + 主题同步(复用首页那套)
src/components/schedule/
  ScheduleShell.tsx            # 顶部标签(日历/待办/提醒/事件/模板)+ 视图容器
  calendar/
    CalendarView.tsx           # 总视图,年/月/周/日切换
    YearGrid.tsx MonthGrid.tsx WeekGrid.tsx DayGrid.tsx
    CalendarCell.tsx           # 单元格,叠加渲染三类
  todo/TodoView.tsx            # 待办清单
  reminder/ReminderView.tsx    # 提醒列表
  reminder/CronVisualizer.tsx  # cron → 人话描述 + 未来触发预览
  event/EventTimeline.tsx      # 事件时间线
  template/TemplateLibrary.tsx # 模板库(可拖拽源)
src/lib/schedule/
  cron.ts                      # cron 解析:下次触发计算 + 人话描述
  date.ts                      # 日历网格计算(基于 date-fns)
src/app/api/schedule/          # 或按实体拆分,见 §5
```

> 备注:也可按视图拆成子路由(`/schedule/calendar`、`/schedule/todos`…)。但笔记模块用的是单页内部切换,为保持一致性**首选内部视图状态**;若后续需要各视图独立 URL 再拆。

## 3. 首页入口接入

在 `src/app/page.tsx` 的 `APPS` 数组追加一项即可(该数组已为扩展预留):

```ts
{ key: 'schedule', href: '/schedule', title: '日程管理',
  description: '待办 · 提醒 · 事件', icon: CalendarDays, available: true }
```

## 4. 数据模型(Prisma Schema)

新增 4 张表 + 分类表,均 `@@map` 小写(对齐现有约定),`ownerId` 关联现有 `User`。

```prisma
model Category {
  id        String   @id @default(cuid())
  name      String
  color     String   @default("#6366f1")
  ownerId   String
  owner     User     @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  todos     Todo[]
  reminders Reminder[]
  events    Event[]
  createdAt DateTime @default(now())
  @@index([ownerId])
  @@map("category")
}

model Todo {
  id         String    @id @default(cuid())
  title      String
  categoryId String?
  category   Category? @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  planStart  DateTime                       // 计划开始
  planEnd    DateTime?                      // 可选结束(时间段)
  done       Boolean   @default(false)
  sortOrder  Int       @default(0)
  ownerId    String
  owner      User      @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  createdAt  DateTime  @default(now())
  updatedAt  DateTime  @updatedAt
  @@index([ownerId, planStart])
  @@map("todo")
}

model Reminder {
  id         String    @id @default(cuid())
  title      String
  cronExpr   String                          // 标准 5 段
  enabled    Boolean   @default(true)
  categoryId String?
  category   Category? @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  webhookUrl String?                         // 预留:后续触发出口
  ownerId    String
  owner      User      @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  createdAt  DateTime  @default(now())
  updatedAt  DateTime  @updatedAt
  @@index([ownerId, enabled])
  @@map("reminder")
}

model Event {
  id         String    @id @default(cuid())
  title      String
  occurredAt DateTime                         // 发生时刻
  log        String?   @db.Text               // 可选简单文本
  categoryId String?
  category   Category? @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  ownerId    String
  owner      User      @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  createdAt  DateTime  @default(now())
  @@index([ownerId, occurredAt])
  @@map("event")
}

model Template {
  id        String   @id @default(cuid())
  type      TemplateType                      // TODO | REMINDER | EVENT
  name      String
  payload   Json                              // 各类型默认字段快照
  ownerId   String
  owner     User     @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  @@index([ownerId, type])
  @@map("template")
}

enum TemplateType { TODO REMINDER EVENT }
```

> `User` 模型需补上反向关系字段(`todos Todo[]` 等)。改完执行 `npx prisma generate`;新库用 `prisma db push`,现有生产库按增量迁移。

## 5. API 设计

按实体拆分,沿用 `/api/files` 的写法(`auth()` 取 `userId` → `checkAndSyncUser` → Prisma → `NextResponse`):

```
/api/schedule/categories   GET POST
/api/schedule/categories/[id]   PATCH DELETE
/api/schedule/todos        GET(?from&to&categoryId) POST
/api/schedule/todos/[id]        PATCH DELETE
/api/schedule/reminders    GET POST
/api/schedule/reminders/[id]    PATCH DELETE
/api/schedule/events       GET(?from&to) POST
/api/schedule/events/[id]       PATCH DELETE
/api/schedule/templates    GET POST
/api/schedule/templates/[id]    DELETE
```

日历总视图用 `from`/`to` 时间窗聚合拉取三类数据(可加一个 `/api/schedule/calendar?from&to` 合并端点减少请求)。

统一鉴权样板:
```ts
const { userId } = await auth()
if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
```

## 6. 第三方库选型(需新增依赖)

| 用途 | 选型 | 理由 |
|------|------|------|
| 日期计算 | `date-fns` | 轻量、tree-shakeable,构建日历网格 |
| Cron 下次触发 | `cron-parser` | 由 cronExpr 算未来 N 次触发时间 |
| Cron 人话描述 | `cronstrue`(含 zh 本地化) | 表达式可视化文案 |
| 拖拽 | `@dnd-kit/core` | React 19 兼容,模板→日历拖放、日历内拖动 |
| 日历 UI | **自研网格**(基于 date-fns) | 完全贴合 `nd-*` 设计系统;FullCalendar 体量大、定制样式成本高 |

`src/lib/schedule/cron.ts` 封装:
```ts
computeNextRuns(cronExpr: string, count = 5): Date[]   // cron-parser
describeCron(cronExpr: string): string                 // cronstrue zh
```

## 7. 提醒触发(本期预留)

- 本期**不做后台调度**:只存规则,前端用 `computeNextRuns` 展示「下次触发时间」。
- 预留出口:`Reminder.webhookUrl` 字段 + `src/lib/schedule/trigger.ts` 里 `triggerReminder(reminder)` 桩函数(当前 no-op / 仅日志)。
- 后续接入方案(留档):独立定时进程(参考现有 `src/collab-server.js` 常驻服务模式)扫描到期规则 → 调 `triggerReminder` → POST webhook。

## 8. 分阶段实施计划

| 阶段 | 内容 | 产出 |
|------|------|------|
| P0 | Prisma 建模 + `generate/db push` + 首页加入口 | 数据层就绪,入口可见 |
| P1 | Category CRUD + 通用 API 样板 | 分类可用 |
| P2 | 日历总视图(月视图先行,再年/周/日) | 核心骨架 |
| P3 | 待办:清单视图 + 日历叠加 + 勾选完成 | 待办闭环 |
| P4 | 事件:手动记录 + 时间线视图 | 事件闭环 |
| P5 | 提醒:cron 存储 + CronVisualizer(描述+预览) | 提醒闭环(不推送) |
| P6 | 模板库 + `@dnd-kit` 拖拽到日历、日历内拖动调整 | 编排体验 |
| P7 | 提醒 webhook 触发接入(独立里程碑) | 真实推送 |

## 9. 风险与注意

- **定制版 Next.js**:写路由/handler 前先查 `node_modules/next/dist/docs/`(见 AGENTS.md)。
- **表名大小写**:新表务必 `@@map` 小写,否则开发 MySQL 报 `P2021`。
- **Prisma 生成**:改 schema 后必跑 `prisma generate`;建议加 `postinstall` 脚本。
- **时区**:`occurredAt`/`planStart` 存 UTC,前端按本地时区渲染;cron 触发计算需显式指定时区(cron-parser 的 `tz` 选项)。
