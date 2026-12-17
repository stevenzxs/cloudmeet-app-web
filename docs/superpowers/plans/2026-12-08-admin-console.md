# CloudMeet 管理后台实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 CloudMeet 新增管理后台：登录页改造 + AdminLayout（概览/用户管理/运维管理/系统设置），并补齐后端统计、删除用户、运维监控接口与 8 位初始密码。

**Architecture:** 前端在 `cloudmeet-app-web`（Vue 3 + TS + @nuxt/ui v4 + Tailwind v4）内新增 `AdminLayout` 嵌套路由与 4 个视图，全部路由懒加载；后端在 `cloudmeet-api`（Spring Boot 3.5 + PostgreSQL + Flyway）新增 `/mapi/admin/stats`、`/mapi/admin/system` 两组接口，监控采集走 Actuator/Micrometer + OSHI 应用内方案，服务状态由配置驱动的定时探测 + 持久化重启计数。

**Tech Stack:** Vue 3.5 / TS / Vite 8 / @nuxt/ui v4 / axios；Spring Boot 3.5 / Java 17 / MyBatis Plus / JdbcTemplate / PostgreSQL / Flyway / OSHI。

**Spec:** `docs/superpowers/specs/2026-12-08-admin-console-design.md`（含验收标准 §9，设计稿 `docs/design/admin-console-design.pen`）

**涉及两个仓库：**
- 后端：`D:\code\jitsi\cloudmeet-api`（基础包 `com.jitsimeet.api`）
- 前端：`D:\code\jitsi\cloudmeet-app-web`

## Global Constraints

- 前端路由全部 `() => import()` 懒加载；admin 代码不得进入 `/cm/desktop`、会议页首屏 chunk
- 新增视图用 Tailwind 类时，必须在 `src/nuxt-ui.css` 登记对应 `@source` 行
- 配色只用 `src/style.css` 的 CSS 变量，禁止硬编码颜色（设计稿色值通过变量映射）
- HTTP 一律走 `src/api/request.ts` 的 `get/post/put/del`（自动处理 Cookie 会话 + CSRF + 信封解包）
- 构建目标 `chrome83`；不引入 Pinia；不改 `/cm` 下既有页面（除 LoginView、AdminUsersView）
- 登录页保留：仅 APPROVED 可登录、已登录访问 /login 跳首页、`?redirect=` 跳转
- 后端 schema 变更只能新增 Flyway 脚本（下一个版本 V5），禁止改 V1-V4
- 新接口全部挂 `/admin/**`（继承 `hasRole("ADMIN")`）；明文初始密码只在创建/重置响应出现一次，不落库不打日志
- 初始密码 8 位，字符集 `[A-Za-z0-9]` 去掉 `0O1lI`，`SecureRandom` 生成
- CANCELLED 会议不计入任何统计

## Review Focus

1. **删除自己/最后一个 ADMIN**：接口必须拒绝（400/409），前端收到错误要正常提示——Task 3 测试覆盖
2. **被删用户在 `admin_audit` 有记录**：硬删除不得 FK 违规（V5 改 `ON DELETE SET NULL`）——Task 2/3 测试覆盖
3. **统计口径边界**：RUNNING 但 `started_at` 为 NULL、ENDED 但 `ended_at` 为 NULL 的数据不得让聚合报错（时长按 0 计）——Task 4 测试覆盖
4. **监控探测目标全部不可达**：接口仍返回 200 且状态为 DOWN，不得超时拖垮 admin 请求（探测异步、有超时上限）——Task 6 测试覆盖
5. **actuator 收敛后**：未登录访问 `/mapi/actuator/health` 返回 401/403，ADMIN 登录后 200——Task 7 测试覆盖

---

## 后端任务（仓库：cloudmeet-api）

### Task 1: 8 位初始密码生成

**Files:**
- Modify: `src/main/java/com/jitsimeet/api/admin/AdminUserService.java`（密码生成处，现为 Base64.url(24 bytes) ≈ 32 字符）
- Test: `src/test/java/com/jitsimeet/api/admin/AdminUserServicePasswordTest.java`（新建）

**Interfaces:**
- Produces: 密码生成私有方法行为变更——返回 8 位字符串，字符集 `23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz`（去掉 `0O1lI`）

- [ ] **Step 1: 写失败测试**

```java
// AdminUserServicePasswordTest
// 通过反射或包私有可见性调用密码生成方法，循环 200 次断言：
// 1) 长度恒为 8；2) 每个字符都在无混淆字符集内（不含 0/O/1/l/I）
```

- [ ] **Step 2: 运行确认失败**

Run: `mvn test -Dtest=AdminUserServicePasswordTest`
Expected: FAIL（方法不存在或返回 32 字符）

- [ ] **Step 3: 实现**

`AdminUserService` 中替换密码生成：`SecureRandom` + 上述字符集取 8 位。创建用户与重置密码两条路径共用同一生成方法。

- [ ] **Step 4: 运行确认通过** + 回归 `AdminUserControllerTest`（临时密码字段消费方）

Run: `mvn test -Dtest='AdminUserServicePasswordTest,AdminUserControllerTest'`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): generate 8-char unambiguous initial passwords"
```

---

### Task 2: Flyway V5 迁移（审计外键 + service_status 表）

**Files:**
- Create: `src/main/resources/db/migration/V5__admin_console.sql`
- Test: `src/test/java/com/jitsimeet/api/admin/AdminMigrationVersionTest.java`（现有，断言最新版本号，需更新）；`src/test/java/com/jitsimeet/api/config/PostgresSchemaIntegrationTest.java`（如断言表清单，需更新）

**Interfaces:**
- Produces: 表 `service_status(name TEXT PK, status TEXT NOT NULL, last_check_at TIMESTAMPTZ, last_uptime_seconds BIGINT, restart_count BIGINT NOT NULL DEFAULT 0, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`；`admin_audit.actor_user_id` / `target_user_id` 改为可空且外键 `ON DELETE SET NULL`

- [ ] **Step 1: 写 V5 脚本**

```sql
-- V5__admin_console.sql
ALTER TABLE admin_audit ALTER COLUMN actor_user_id DROP NOT NULL;
ALTER TABLE admin_audit DROP CONSTRAINT <actor_fk_name>, ADD CONSTRAINT ... FOREIGN KEY (actor_user_id) REFERENCES user_account(id) ON DELETE SET NULL;
-- target_user_id 同样处理（先查 V1 脚本确认实际约束名）
CREATE TABLE service_status (...); -- 字段见 Interfaces
```

- [ ] **Step 2: 更新版本断言测试并运行**

`AdminMigrationVersionTest` 的最新版本断言改为 5；PostgresSchemaIntegrationTest 若枚举表清单则加 `service_status`。
Run: `mvn test -Dtest='AdminMigrationVersionTest,PostgresSchemaIntegrationTest'`
Expected: PASS（集成测试需要本地 Postgres，跳过条件沿用现有测试的做法）

- [ ] **Step 3: Commit**

```bash
git commit -m "feat(admin): V5 migration - audit FK SET NULL + service_status table"
```

---

### Task 3: 删除用户接口 DELETE /admin/users/{id}

**Files:**
- Modify: `src/main/java/com/jitsimeet/api/admin/AdminUserController.java`
- Modify: `src/main/java/com/jitsimeet/api/admin/AdminUserService.java`
- Modify: `src/main/java/com/jitsimeet/api/auth/AdminUserMapper.java`（JdbcTemplate，加 `deleteById` 与 `deleteSessionsByUserId`）
- Test: `src/test/java/com/jitsimeet/api/admin/AdminUserDeleteTest.java`（新建）

**Interfaces:**
- Consumes: Task 2 的 V5 迁移
- Produces: `DELETE /mapi/admin/users/{id}` → 204；错误：`ApiException` 409 `CANNOT_DELETE_SELF` / `CANNOT_DELETE_LAST_ADMIN`（`ApiErrorCode` 加枚举值）；删除同事务清理 `user_session` 并写 `admin_audit`

- [ ] **Step 1: 写失败测试**

```java
// AdminUserDeleteTest（沿用 AdminUserControllerTest 的测试套路）
// 1) 管理员删除普通用户 → 204，再查列表不存在
// 2) 删除自己 → 409 CANNOT_DELETE_SELF
// 3) 删除最后一个 ADMIN → 409 CANNOT_DELETE_LAST_ADMIN
// 4) 删除在 admin_audit 有记录的用户 → 204（V5 外键 SET NULL 生效）
// 5) USER 角色调用 → 403
```

- [ ] **Step 2: 运行确认失败**

Run: `mvn test -Dtest=AdminUserDeleteTest`
Expected: FAIL（404/405，接口不存在）

- [ ] **Step 3: 实现**

`AdminUserController` 加 `@DeleteMapping("/{id}")`；`AdminUserService.deleteUser(UUID id, UserProfileResponse actor)`：校验非本人、若目标为 ADMIN 则校验 `count(role='ADMIN' AND id<>id) > 0`，事务内先删 `user_session` 再删 `user_account`，写审计。

- [ ] **Step 4: 运行确认通过 + 回归**

Run: `mvn test -Dtest='AdminUser*'`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): DELETE /admin/users/{id} with self/last-admin guards"
```

---

### Task 4: Dashboard 统计接口 GET /admin/stats/overview

**Files:**
- Create: `src/main/java/com/jitsimeet/api/admin/AdminStatsController.java`
- Create: `src/main/java/com/jitsimeet/api/admin/dto/AdminStatsOverviewResponse.java`
- Modify: `src/main/java/com/jitsimeet/api/mapper/MeetingMapper.java`（聚合查询）或新建 `AdminStatsMapper`（JdbcTemplate，与 admin 域一致，推荐）
- Test: `src/test/java/com/jitsimeet/api/admin/AdminStatsControllerTest.java`（新建）

**Interfaces:**
- Produces（响应 JSON，字段名即契约，前端 Task 9 直接消费）:

```json
{
  "running":   { "count": 0, "totalSeconds": 0 },
  "scheduled": { "count": 0, "totalSeconds": 0 },
  "ended":     { "count": 0, "totalSeconds": 0 },
  "users":     { "total": 0, "approved": 0, "pending": 0, "disabled": 0, "rejected": 0 }
}
```

口径（spec §7.1）：running=`status='RUNNING'` 时长 `now()-started_at`；scheduled=`SCHEDULED` 时长 `scheduled_end_time-scheduled_start_time`；ended=`ENDED` 时长 `ended_at-started_at`；时间为 NULL 的行时长按 0 计；CANCELLED 不计入。

- [ ] **Step 1: 写失败测试**（用 Postgres 集成测试支持类插入构造数据）

```java
// AdminStatsControllerTest
// 造数：2 RUNNING(一个 started_at=null)、1 SCHEDULED、3 ENDED、1 CANCELLED、若干用户
// 断言各 count 与 totalSeconds 精确值；CANCELLED 不出现在任何组；USER 角色 403
```

- [ ] **Step 2: 运行确认失败** → `mvn test -Dtest=AdminStatsControllerTest`，Expected: FAIL

- [ ] **Step 3: 实现**（JdbcTemplate 单条聚合 SQL，`COALESCE` 处理 NULL 时长）

- [ ] **Step 4: 运行确认通过**，Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): stats overview endpoint for dashboard"
```

---

### Task 5: 服务器资源指标接口 GET /admin/system/metrics

**Files:**
- Modify: `pom.xml`（加 `com.github.oshi:oshi-core`，版本与 Java 17 兼容，如 6.x）
- Create: `src/main/java/com/jitsimeet/api/admin/AdminSystemController.java`
- Create: `src/main/java/com/jitsimeet/api/admin/SystemMetricsService.java`（OSHI 采样 + 网络速率两次采样差值，实例内保持上次采样）
- Test: `src/test/java/com/jitsimeet/api/admin/AdminSystemMetricsTest.java`（新建）

**Interfaces:**
- Produces（响应契约，前端 Task 11 消费）:

```json
{
  "cpuPercent": 37.2,
  "memory": { "usedBytes": 0, "totalBytes": 0, "percent": 0 },
  "disks": [ { "mount": "/", "usedBytes": 0, "totalBytes": 0, "percent": 0 } ],
  "network": { "rxBytes": 0, "txBytes": 0, "rxPerSec": 0, "txPerSec": 0 }
}
```

- [ ] **Step 1: 写失败测试**

```java
// AdminSystemMetricsTest
// 调用服务/接口断言：字段齐全；percent 均在 [0,100]；totalBytes>0；
// 连续两次调用 network.rxPerSec 为有限非负值；USER 角色 403
```

- [ ] **Step 2: 运行确认失败** → `mvn test -Dtest=AdminSystemMetricsTest`，Expected: FAIL

- [ ] **Step 3: 实现**：OSHI `SystemInfo` 单例注入；CPU 用 `CentralProcessor#getSystemCpuLoadBetweenTicks`（持有上次 ticks）；内存 `GlobalMemory`；磁盘 `FileSystem.getFileStores`（过滤只读/伪文件系统）；网络 `NetworkIF`，速率=(本次-上次)/间隔秒

- [ ] **Step 4: 运行确认通过**，Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): system metrics endpoint via OSHI"
```

---

### Task 6: 会议服务状态探测 + GET /admin/system/services

**Files:**
- Create: `src/main/java/com/jitsimeet/api/admin/ServiceWatchdogProperties.java`（`app.monitoring.services`: name+url+uptimeHeader 可选；`app.monitoring.interval-seconds` 默认 30、`timeout-ms` 默认 3000）
- Create: `src/main/java/com/jitsimeet/api/admin/ServiceWatchdogService.java`（`@Scheduled` 探测 + 内存快照 + `service_status` 表持久化重启计数）
- Create: `src/main/java/com/jitsimeet/api/admin/dto/AdminServiceStatusResponse.java`
- Modify: `src/main/java/com/jitsimeet/api/admin/AdminSystemController.java`（加 GET `/services`）
- Test: `src/test/java/com/jitsimeet/api/admin/ServiceWatchdogServiceTest.java`（新建）

**Interfaces:**
- Consumes: Task 2 的 `service_status` 表
- Produces: `GET /mapi/admin/system/services` → `{ "services": [ { "name": "...", "status": "UP"|"DOWN"|"UNKNOWN", "lastCheckAt": "...", "restartCount": 0 } ] }`
- 重启判定（spec §7.3）：DOWN→UP 跳变，或目标 uptime（若配置可解析）小于上次观测值 → `restart_count+1` 落库
- 服务清单默认配置示例（compose 内网地址）：`cloudmeet-web=http://cloudmeet-web/`、`cloudmeet-jicofo=http://cloudmeet-jicofo:8888/about/health`、`cloudmeet-jvb=http://cloudmeet-jvb:8080/about/health`、`cloudmeet-prosody=http://cloudmeet-prosody:5280/`、`cloudmeet-app-web=http://cloudmeet-app-web/`（实现者按实际端点微调）

- [ ] **Step 1: 写失败测试**（探测目标用 JDK `HttpServer` 打桩）

```java
// ServiceWatchdogServiceTest
// 1) 桩 200 → 状态 UP；桩关断 → DOWN；未配置 → UNKNOWN 不出现（无配置即无条目）
// 2) DOWN→UP 一次后 restart_count 持久化为 1（用 H2/Postgres 测试支持）
// 3) 全部目标不可达时 GET /services 仍在超时上限内返回 200 全 DOWN
// 4) USER 角色 403
```

- [ ] **Step 2: 运行确认失败** → Expected: FAIL

- [ ] **Step 3: 实现**（`RestTemplate`/`HttpClient` 带超时；`@Scheduled(fixedDelayString)`；探测结果先入内存快照，接口读快照不阻塞）

- [ ] **Step 4: 运行确认通过**，Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): service watchdog with persisted restart counts"
```

---

### Task 7: Actuator 收敛为仅管理员

**Files:**
- Modify: `src/main/resources/application.yml`（`management.endpoints.web.exposure.include=health`、`management.endpoint.health.show-details=never`）
- Modify: `src/main/java/com/jitsimeet/api/auth/CsrfConfiguration.java`（`/actuator/**` 加 `hasRole("ADMIN")`，注意 context-path 下的匹配写法）
- Test: `src/test/java/com/jitsimeet/api/auth/AuthSecurityConfigurationTest.java`（现有，加用例）

- [ ] **Step 1: 写失败测试**：匿名 GET `/mapi/actuator/health` → 401/403；ADMIN 会话 → 200
- [ ] **Step 2: 运行确认失败**（当前公开，匿名 200）→ Expected: FAIL
- [ ] **Step 3: 实现配置**
- [ ] **Step 4: 运行确认通过 + 全量安全测试回归** `mvn test -Dtest='*Security*,*Authorization*'`，Expected: PASS
- [ ] **Step 5: Commit** `git commit -m "chore(security): restrict actuator health to admins"`

---

## 前端任务（仓库：cloudmeet-app-web）

设计稿：`docs/design/admin-console-design.pen`（5 画板，节点命名含对映 Nuxt UI 组件）。前端验收统一为 `npm run build`（vue-tsc 类型检查）+ `npm test`（回归脚本）+ 浏览器走查截图。

### Task 8: AdminLayout + 嵌套路由迁移

**Files:**
- Create: `src/layouts/AdminLayout.vue`
- Modify: `src/router/index.ts`（`/admin/users` 迁入 `/admin` 嵌套，name `admin-users` 保留；新增 `/admin` 重定向 `/admin/dashboard`）
- Modify: `src/nuxt-ui.css`（加 `@source './layouts/AdminLayout.vue';` 及后续新视图）

**Interfaces:**
- Produces: `AdminLayout`（侧边栏：云会议 品牌 + 概览/用户管理/运维管理/系统设置导航 + 当前路由高亮；顶栏：页面标题 + 管理员名 + 头像 + 退出按钮调 `useAuthStore().logout`）；路由结构 `/admin/{dashboard,users,ops,settings}` 均 `meta: { requiresAdmin: true }` 且懒加载

- [ ] **Step 1: 实现 AdminLayout.vue**（按设计稿 02 画板；只用 CSS 变量配色；退出后 `router.replace({ name: 'login' })`）
- [ ] **Step 2: 改路由为嵌套结构**（`component: () => import('../layouts/AdminLayout.vue')`，children 懒加载）
- [ ] **Step 3: 验证**

Run: `npm run build`
Expected: 通过；产物中出现独立的 admin chunk（确认懒加载生效）；既有 chunk 无明显变化

- [ ] **Step 4: 浏览器走查**：`/cm/admin/users` 在新布局内渲染、守卫仍拦截非管理员、其余既有页面无回归
- [ ] **Step 5: Commit** `git commit -m "feat(admin): AdminLayout with nested admin routes"`

---

### Task 9: Dashboard 页面

**Files:**
- Create: `src/api/adminStatsApi.ts`
- Create: `src/views/admin/DashboardView.vue`
- Modify: `src/router/index.ts`（加 `dashboard` child）
- Modify: `src/nuxt-ui.css`（`@source`）

**Interfaces:**
- Consumes: Task 4 响应契约；路由名建议 `admin-dashboard`
- Produces: `adminStatsApi.overview(): Promise<StatsOverview>`；时长格式化工具 `formatDuration(seconds): "X 小时 Y 分钟"`（可放 `src/utils/`）

- [ ] **Step 1: 写 `adminStatsApi.ts`**（`get('/admin/stats/overview')`，TS 类型与 Task 4 契约一致）
- [ ] **Step 2: 实现 DashboardView.vue**（4 统计卡 + 刷新按钮，按设计稿；加载/错误态用 UAlert）
- [ ] **Step 3: 验证** `npm run build` + `npm test` 通过；浏览器核对卡片数据与接口一致
- [ ] **Step 4: Commit** `git commit -m "feat(admin): dashboard stats page"`

---

### Task 10: 用户管理页改造（删除 + 8 位密码文案）

**Files:**
- Modify: `src/api/adminUsersApi.ts`（加 `deleteUser(id): Promise<void>` → `del('/admin/users/{id}')`）
- Modify: `src/views/AdminUsersView.vue`（行内加删除操作 + ConfirmDialog 二次确认；初始密码弹窗文案改"8 位初始密码仅显示一次，请立即复制"；移除自带"返回会议首页"页头，由 AdminLayout 接管）

**Interfaces:**
- Consumes: Task 3 接口；Task 8 布局

- [ ] **Step 1: 加 `deleteUser` API**
- [ ] **Step 2: 页面加删除操作**（ConfirmDialog；409 错误toast 原样展示后端 msg；成功后刷新列表）
- [ ] **Step 3: 弹窗文案与页头调整**
- [ ] **Step 4: 验证** `npm run build` + `npm test`；浏览器走查删除/创建密码弹窗
- [ ] **Step 5: Commit** `git commit -m "feat(admin): user deletion and 8-char password modal copy"`

---

### Task 11: 运维管理页面

**Files:**
- Create: `src/api/adminOpsApi.ts`
- Create: `src/views/admin/AdminOpsView.vue`
- Modify: `src/router/index.ts`（加 `ops` child）、`src/nuxt-ui.css`

**Interfaces:**
- Consumes: Task 5/6 响应契约；路由名 `admin-ops`
- Produces: `adminOpsApi.metrics()` / `adminOpsApi.services()`；页面 30s 自动刷新 + 手动刷新（`setInterval`，组件卸载清理，`document.hidden` 时暂停）

- [ ] **Step 1: 写 `adminOpsApi.ts`**（类型与 Task 5/6 契约一致）
- [ ] **Step 2: 实现 AdminOpsView.vue**（指标卡含进度条、Live 徽章、服务表含 UP/DOWN 徽章与重启次数，按设计稿；字节数格式化 `GB/MB`）
- [ ] **Step 3: 验证** `npm run build` + `npm test`；浏览器核对指标渲染与自动刷新
- [ ] **Step 4: Commit** `git commit -m "feat(admin): ops monitoring page"`

---

### Task 12: 系统设置页面（主题切换）

**Files:**
- Create: `src/views/admin/AdminSettingsView.vue`
- Modify: `src/router/index.ts`（加 `settings` child）、`src/nuxt-ui.css`

**Interfaces:**
- Consumes: `window.setTheme('light'|'dark')`、`localStorage['cloudmeet-theme']`（现有机制，见 `src/utils/theme.ts`）；路由名 `admin-settings`

- [ ] **Step 1: 实现 AdminSettingsView.vue**（深色/浅色选项卡含预览，当前主题带"当前"徽章；点击即 `window.setTheme` 并更新选中态）
- [ ] **Step 2: 验证** `npm run build` + `npm test`；浏览器验证所有 admin 页面主题即时切换且刷新后保持
- [ ] **Step 3: Commit** `git commit -m "feat(admin): settings page with theme switch"`

---

### Task 13: 登录页改造（中文 + 管理员默认落 Dashboard）

**Files:**
- Modify: `src/views/LoginView.vue`

**Interfaces:**
- Consumes: `useAuthStore().login` 返回的 profile（`role` 字段）；既有 redirect 逻辑
- 约束：仅 APPROVED 可登录、已登录访问 /login 跳首页、`?redirect=` 优先 —— 全部保留

- [ ] **Step 1: 文案中文化 + 按设计稿调整样式**（紫色 Hero + 白卡片，仅用 CSS 变量；@source 已含 LoginView）
- [ ] **Step 2: 登录后跳转逻辑**：`redirect` 参数优先；无 redirect 时 `role === 'ADMIN'` → `/admin/dashboard`，否则 `/desktop`
- [ ] **Step 3: 验证** `npm run build` + `npm test`；浏览器走查：管理员登录落 Dashboard、普通用户落 /desktop、redirect 参数生效、非 APPROVED 被拒
- [ ] **Step 4: Commit** `git commit -m "feat(admin): localize login page, admins land on dashboard"`

---

## 端到端验收（所有任务完成后）

对照 spec §9 逐条走查：管理员登录落 Dashboard → 四组统计与数据库一致 → 创建用户得 8 位密码且关闭后不可再查 → 删除用户有确认/审计/不能删自己与最后管理员 → 运维页指标合理、停一个服务显示 DOWN 且重启计数变化 → 主题切换全 admin 页面生效并持久 → 既有 /cm 页面无回归 → `npm run verify`（前端）与 `mvn test`（后端）全绿。
