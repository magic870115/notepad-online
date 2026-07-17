# 日程 · 重复块 / 计划 / 课表 — 设计方案

> 状态:定稿 · 2026-07-17 · 方案 A(新增「重复块」,不重构现有类型)

## 1. 目标

在现有 待办/事件/提醒/模板/目标 基础上,支持「每周(或每月)重复的计划」:课程表、饮食计划、运动计划。核心诉求:**能看、能拖、带时长、可选打卡(不要坚持率)、按学期等区间生效**。

## 2. 概念模型

```
分类(树, 两层用)
  课表(顶层, 组织桶)
    └ 三年级课表(子 = 一张具体计划; 有效期=学期; 默认周期=周)
         ├ 模板(科目蓝图): 语文(蓝,45min) 数学(红,45min)
         └ 重复块(实例): 周一8:00语文 / 周三8:00语文 …
```

- **分类**:加 `parentId` 成树。「计划」这层(子分类)承载 `有效期` + `默认周期`。筛选按 parentId **向下汇总**。
- **重复块 (Block)**:新增类型。时间 = 指定日期 / 每周 / 每月;带 `时长`;可选 `打卡`;归属一个分类。周/日视图渲染成有时长的块,可拖(改期)、拖边缘(改时长)。
- **模板**:升级为「可重复蓝图」(带重复+时长+颜色默认值,归属分类)。排课时拖模板到网格 → 生成重复块。
- 待办/事件/提醒:各自侧重不变,共享「时间 + 时长 + 完成」的思路。

## 3. 数据模型

### 3.1 Category(扩展)
- `parentId` String? — 自关联树(SET NULL)
- `activeStart` / `activeEnd` DateTime? — 有效期(挂在「计划」层)
- `cadence` String? — `week | month`,默认周期(排课用哪种网格)

### 3.2 Block(重复块,新)
| 字段 | 说明 |
|------|------|
| recurType | `once` / `weekly` / `monthly` |
| startAt DateTime? | once:具体时刻 |
| weekdays String? | weekly:`"1,3,5"`(0=周日..6=周六) |
| dayOfMonth Int? | monthly:几号 |
| startMinute Int? | weekly/monthly:当天分钟数(8:00=480) |
| durationMin Int | 时长,默认 60 |
| checkable Boolean | 是否可打卡 |
| color String? | 覆盖色(否则用分类/模板色) |
| categoryId String? | 归属分类(计划) |
| templateId String? | 来源蓝图(可空) |
| title / ownerId / sortOrder / createdAt / updatedAt | — |

### 3.3 BlockCompletion(打卡,新)
`{ blockId, date('yyyy-mm-dd'), ownerId }`,`@@unique([blockId,date])`。存在=已打卡,切换=增删。**不做任何聚合统计**。

### 3.4 Template(升级,后续阶段)
加 `categoryId`;payload 带 `recur / durationMin / color` 默认值。类型加 `BLOCK`。

## 4. 重复规则:为何用显式字段而非 cron

课表块需要**时长**和**周几集合**,且排课 UI 要直接编辑这些。cron 无法表达时长、编辑也绕。故 Block 用显式 `recurType + weekdays + startMinute + durationMin`。提醒仍用 cron(侧重通知,已实现)。日历展开:在可见区间内按规则枚举出现次数,受分类有效期裁剪。

## 5. 分阶段落地

- **P0**:Category 加 `parentId/activeStart/activeEnd/cadence`(schema+两库 DDL+API)。
- **P1**:Block + BlockCompletion 模型 + CRUD API + 打卡接口。
- **P2**:日历聚合把 Block 在可见区间展开(受有效期裁剪),周/日视图渲染成**时长块**;可拖改期、拖边缘改时长;打卡勾选。
- **P3**:周视图「排课模式」+ 模板升级(科目蓝图),拖模板建块。
- **P4**:分类树 UI(两层、向下汇总筛选、编辑改父级)。

P0/P1 为纯数据+API(可 e2e 验证),P2–P4 为交互。
