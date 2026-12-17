# CloudMeet 管理后台设计文档

日期：2026-12-08
状态：待批准
涉及仓库：`cloudmeet-app-web`（前端主交付）、`cloudmeet-api`（后端配套改动）

## 1. 意图与背景

CloudMeet 目前只有面向参会用户的界面，管理员没有统一入口。本项目建设一个 Web 管理后台，覆盖四个功能区：会议统计概览（Dashboard）、用户管理、运维监控、系统设置，外加登录入口调整。

前端在现有 `cloudmeet-app-web` 仓库内演进（Vue 3.5 + TS + Vite 8 + @nuxt/ui v4 + Tailwind v4 + 自研 CSS 变量主题），后端在 `cloudmeet-api`（Spring Boot 3.5 + PostgreSQL + Flyway）补齐缺失接口。

工作流约定（用户指定）：**设计文档 → Pencil 设计稿 → 代码**。设计稿用 Pencil `.pen` 文件制作，视觉规范参考 Nuxt UI v4 官方 Figma Community 设计稿（与前端实际组件库 @nuxt/ui v4 一一对应）。

## 2. 目标 / 非目标 / 反目标

### 目标

- 管理员通过 `/cm/login` 登录后进入管理后台，左侧导航切换四个功能区
- Dashboard 展示：进行中会议数与总时长、预定会议数与总时长、历史会议数与总时长、用户总数
- 用户管理：分页列表、搜索/筛选、创建用户（后端生成 **8 位随机初始密码，仅显示一次**）、删除用户、重置密码、管理员设密码、审批/禁用/启用（后四项为已有能力）
- 运维管理：服务器 CPU / 内存 / 硬盘 / 网络流量实时指标；各会议服务在线状态与重启次数
- 系统设置：明暗主题切换（复用现有 `window.setTheme` 机制）
- 后端补齐：统计接口、删除用户接口、监控接口、8 位密码生成策略

### 非目标

- 不改参会用户侧页面（Home / Desktop / Meeting / Mobile / Invite / Register / PendingApproval 一律不动）
- 不做细粒度 RBAC（沿用现有 `USER / ADMIN` 两角色）
- 不做图表类历史趋势（本期只展示当前值与累计值，不做时序图表）
- 不引入 Prometheus / node-exporter 等外部监控组件
- 不改登录认证机制（沿用 Session Cookie）

### 反目标（即使功能能跑也算失败）

- 任何对既有 `/cm` 页面的行为或样式回归
- 初始密码在服务器日志、数据库或二次响应中泄露（只在创建/重置接口的响应里出现一次）
- 新 admin 页面破坏现有双主题机制（只允许使用 CSS 变量，禁止硬编码颜色）
- 运维监控给宿主机或数据库带来可感知负载

## 3. 约束

### 3.1 前端约束（来自仓库现状侦察）

- 部署 base 为 `/cm/`，路由路径不带 `/cm` 前缀；构建目标 `chrome83`（Android WebView 兼容，新语法/依赖受限）
- HTTP 一律走 `src/api/request.ts`（自动处理 Cookie 会话 + CSRF token + 统一信封解包），禁止裸 fetch/axios
- 路由守卫：新增 admin 页面挂 `meta: { requiresAdmin: true }` 即可复用现有守卫
- **新增视图若使用 Tailwind 类，必须在 `src/nuxt-ui.css` 登记对应 `@source` 行**（现有文件对 LoginView/AdminUsersView 就是这么做的）
- 主题：只能用 `src/style.css` 的 CSS 变量（`--bg-0` / `--panel-solid` / `--accent` / `--text-hi` 等），切换走 `window.setTheme('light'|'dark')`
- 登录页既有行为必须保留：仅 `APPROVED` 状态可登录；已登录 APPROVED 用户访问 `/login` 跳转首页；`?redirect=` 参数跳转逻辑不变
- 状态管理用手写 ref 单例 composable（`src/stores/` 模式），不引入 Pinia
- **新增路由必须保持 `() => import()` 懒加载**（现有路由全部如此）：admin 页面代码打成独立 chunk，只在访问 `/cm/admin/*` 时加载，不得让 `/cm/desktop`、会议页等既有路径的首屏包变大

### 3.2 后端约束

- 统一前缀 `/mapi`（context-path）；`/admin/**` 已被 Spring Security 要求 `ROLE_ADMIN`
- 数据库 PostgreSQL，schema 变更必须新增 Flyway 迁移脚本（下一个版本号 V5），禁止改旧脚本
- 用户密码 BCrypt 存储
- 随机密码生成当前为 32 字符 Base64（`AdminUserService`），本次改为 8 位混合字符集
- 会议表 `meeting.status`：`SCHEDULED / RUNNING / ENDED / CANCELLED`，字段含 `started_at / ended_at / scheduled_start_time / scheduled_end_time`，统计口径可直接 SQL 聚合
- `/mapi/actuator/health` 当前公开可访问，本次顺手收敛到仅管理员

## 4. 方案选型（已与需求方确认）

| 决策点 | 选项 | 结论 |
|---|---|---|
| 设计稿形式 | A. Pencil `.pen`（参考 Nuxt UI v4 Figma）／B. HTML 原型／C. 文字线框 | **选 A**：可复用资产，与 @nuxt/ui v4 组件一一对应 |
| Admin 布局 | A. `AdminLayout.vue` + 嵌套路由／B. 每页独立壳 | **选 A**：统一侧边栏导航，现有用户管理页迁入（页面文件不动，仅改路由表） |
| 监控采集 | A. Actuator + Micrometer + OSHI 应用内采集／B. node-exporter + Prometheus | **选 A**：零新增部署组件 |
| 文档拆分 | A. 一份文档覆盖前后端／B. 两份 | **选 A**：功能耦合，后端改动仅四个点 |

## 5. 信息架构与路由设计

### 5.1 路由表变更（`src/router/index.ts`）

```
/login                      公开（修改：管理员登录后默认进 /admin）
/admin                      AdminLayout（新增），meta: { requiresAdmin: true }
  ├── /admin                重定向到 /admin/dashboard
  ├── /admin/dashboard      DashboardView.vue（新增）
  ├── /admin/users          AdminUsersView.vue（现有文件迁入嵌套路由，文件本身不改路径）
  ├── /admin/ops            AdminOpsView.vue（新增）
  └── /admin/settings       AdminSettingsView.vue（新增）
```

- `admin-users` 路由 name 保留不变（守卫与既有跳转可能引用）
- 其余现有路由一律不动

### 5.2 AdminLayout（新增 `src/layouts/AdminLayout.vue`）

```
┌──────────────────────────────────────────────┐
│ 顶栏: CloudMeet 管理后台        用户名 ▾ 退出 │
├──────────┬───────────────────────────────────┤
│ 侧边栏    │                                   │
│ ▸ 概览    │        <RouterView />             │
│ ▸ 用户管理 │        （各 admin 页面）           │
│ ▸ 运维管理 │                                   │
│ ▸ 系统设置 │                                   │
└──────────┴───────────────────────────────────┘
```

- 侧边栏高亮当前路由；宽度约 220px，移动端折叠为图标栏（chrome83 兼容，不用新特性）
- 全部配色用 CSS 变量，自动跟随主题

## 6. 页面设计

### 6.1 登录页（修改 `LoginView.vue`）

- 功能逻辑不变（认证流程、APPROVED 限制、redirect 参数全部保留）
- 调整点：登录成功后，若用户 `role === 'ADMIN'` 且无 redirect 参数，默认跳转 `/admin/dashboard`（普通用户仍跳 `/desktop`）
- 视觉按 Pencil 设计稿对齐 Nuxt UI v4 风格（卡片式登录框，居中，双主题）

### 6.2 Dashboard（新增 `DashboardView.vue`）

统计卡片网格（桌面 4 列 / 窄屏 2 列）：

| 卡片 | 内容 |
|---|---|
| 进行中会议 | 会议数 + 累计已进行时长 |
| 预定会议 | 会议数 + 预定总时长 |
| 历史会议 | 会议数 + 实际总时长 |
| 用户 | 用户总数（可附分状态小字：正常/待审批/已禁用） |

- 数据来自 `GET /mapi/admin/stats/overview`，页面加载时拉取，提供手动刷新按钮；时长格式化（`X 小时 Y 分钟`）在前端做
- 卡片用 Nuxt UI 组件 + CSS 变量，遵循设计稿

### 6.3 用户管理（修改 `AdminUsersView.vue`）

已有能力全部保留：分页（20/页）、状态筛选、关键字搜索、创建、审批/拒绝、禁用/启用、重置密码、管理员设密码、临时密码仅显示一次的弹窗。

新增：

- **删除用户**：行内"删除"操作，`ConfirmDialog` 二次确认后调 `DELETE /mapi/admin/users/{id}`；删除为硬删除（管理后台定位，配合后端校验：禁止删除自己、禁止删除最后一个 ADMIN）
- 初始/重置密码弹窗文案明确"8 位初始密码仅显示一次，请立即复制"
- 迁入 AdminLayout 后，移除页面自带的"返回会议首页"页头（由布局接管导航）

### 6.4 运维管理（新增 `AdminOpsView.vue`）

两个区块：

**服务器资源**（来自 `GET /mapi/admin/system/metrics`，30s 自动刷新 + 手动刷新）：

- CPU 使用率（%）、内存（已用/总量 + %）、硬盘（已用/总量 + %，挂载点列表）、网络流量（累计收/发，含速率）

**会议服务状态**（来自 `GET /mapi/admin/system/services`）：

- 服务列表表格：名称、状态（在线/异常/未知）、最近检查时间、累计重启次数
- 服务清单由后端配置驱动（见 7.3）

### 6.5 系统设置（新增 `AdminSettingsView.vue`）

- 主题切换：浅色 / 深色（跟随 `window.setTheme`，当前值从 `localStorage['cloudmeet-theme']` 读取）
- 页面结构预留扩展位（后续设置项以卡片追加）

## 7. 后端设计（cloudmeet-api 改动）

### 7.1 Dashboard 统计接口（新增）

```
GET /mapi/admin/stats/overview
→ {
    running:  { count: number, totalSeconds: number },   // status=RUNNING，时长 = now() - started_at
    scheduled:{ count: number, totalSeconds: number },   // status=SCHEDULED，时长 = scheduled_end - scheduled_start
    ended:    { count: number, totalSeconds: number },   // status=ENDED，时长 = ended_at - started_at
    users:    { total: number, approved: number, pending: number, disabled: number, rejected: number }
  }
```

- 实现：`MeetingMapper`（MyBatis Plus 聚合查询）+ `user_account` 按 status 分组 count
- CANCELLED 会议不计入任何统计

### 7.2 用户管理补缺口

- **新增 `DELETE /mapi/admin/users/{id}`**：硬删除；校验——不能删除当前登录管理员自己；不能删除最后一个 `role=ADMIN` 的账号；操作写入 `admin_audit`
- **硬删除与外键的处理（设计者已定）**：V5 迁移将 `admin_audit.actor_user_id` / `target_user_id` 外键改为 `ON DELETE SET NULL`（两列改为可空），审计行保留、被删用户引用置空；`user_session` 行在删除用户的同一事务中先行删除
- **初始密码改 8 位**：`AdminUserService` 密码生成改为 8 位、字符集 `[A-Za-z0-9]` 去掉易混淆字符（`0O1lI`），密码学安全随机源（`SecureRandom`）
- 明文密码仍只在创建/重置响应中返回一次，不落库、不打日志（沿用现有处理方式）

### 7.3 运维监控接口（新增）

**`GET /mapi/admin/system/metrics`**（应用内采集，无外部依赖）：

```
→ {
    cpuPercent: number,                       // Micrometer system.cpu.usage
    memory: { usedBytes, totalBytes, percent },
    disks: [ { mount, usedBytes, totalBytes, percent } ],   // OSHI
    network: { rxBytes, txBytes, rxPerSec, txPerSec }       // OSHI，速率由两次采样差值计算
  }
```

**`GET /mapi/admin/system/services`**：

```
→ { services: [ { name, status: "UP"|"DOWN"|"UNKNOWN", lastCheckAt, restartCount } ] }
```

- 服务清单配置驱动：`app.monitoring.services`（名称 + 健康检查 URL，如 jicofo/jvb/prosody/web 的内部健康端点）
- 后端定时任务（默认 30s）逐个 HTTP 探测，结果存内存缓存供接口读取
- **重启次数判定**：探测到服务从 DOWN 恢复为 UP，或目标返回的 uptime 小于上次观测值，则 `restartCount + 1` 并持久化

**持久化（Flyway V5 新增脚本）**：

- `service_status` 表：`name PK`、`status`、`last_check_at`、`last_uptime_seconds`、`restart_count`、`updated_at`
- 同脚本处理 §7.2 的 `admin_audit` 外键调整

### 7.4 安全收尾

- `application.yml` 增加 `management.*` 配置：actuator 仅暴露 `health`，且 `/mapi/actuator/**` 在 Security 配置中收敛为 `hasRole("ADMIN")`（已查证：部署 compose 中唯一的 healthcheck 是 postgres 的 `pg_isready`，无任何组件依赖该端点，收敛安全）
- 新增监控接口全部挂在 `/admin/**` 下，自动继承 ADMIN 角色校验

## 8. 设计稿阶段（文档批准后进行）

1. 用 Pencil 创建 `.pen` 设计文件（存放于 `cloudmeet-app-web/docs/design/` 或需求方指定位置）
2. 参考 Nuxt UI v4 Figma Community 稿的组件规范（按钮、输入框、卡片、表格、弹窗、徽标），逐页面出稿：登录页、AdminLayout 框架、Dashboard、用户管理、运维管理、系统设置
3. 每页稿用 Pencil 截图校验布局（对齐、间距、双主题变量标注）
4. 设计稿经需求方确认后，进入代码实现阶段（届时另起实现计划）

## 9. 验收要点

- 管理员登录 → 默认落 Dashboard；普通用户登录 → 仍落 `/desktop`
- Dashboard 四组数字与数据库实际一致
- 创建用户得到 8 位初始密码，关闭弹窗后任何途径无法再获取明文
- 删除用户有确认、有审计、不能删自己/最后管理员
- 运维页各指标正常展示且数值合理；停掉一个被监控服务能在页面上看到 DOWN 与重启计数变化
- 主题切换在所有 admin 页面即时生效且刷新后保持
- 既有 `/cm` 全部页面无回归；`npm run verify`（build + test）通过；后端现有测试通过

## 10. 留给实现者的空间

- Dashboard 卡片的具体视觉细节、图标选择（以 Pencil 设计稿为准）
- 运维页指标的展示组件形态（进度环/进度条/数字，设计稿定）
- 服务健康探测的具体 URL 清单与部署环境对齐
- 统计接口的 SQL 写法细节（MyBatis Plus 聚合 vs 手写 XML）
- 前端定时刷新的实现细节（setInterval 清理、页面不可见时暂停）
