# 管理设置服务方案卡片实施计划

> **执行说明：**按任务逐项实施；每个任务先编写失败测试，再实现并运行验证。本计划涵盖 App Web、CloudMeet API 和 Jigasi，不包含发布或部署。

**目标：**将更新后的 Pencil 设计中已有的“会议纪要服务方案”卡片实现到 App Web，并补齐使卡片真实可用所必需的 API/Jigasi 配置契约，让管理员能够选择阿里百炼或会管方案并配置对应端点。

**架构：**以现有 `.pen` 画板为 UI 依据，不修改设计稿。保留现有主题、百炼 ASR、千问总结卡片及其既有契约。新增持久化的服务方案管理设置，由 API 提供管理读写接口，并让会议总结运行时与 Jigasi 新转录会话读取同一有效方案。只要任意视频会议处于进行中，管理端就拒绝方案保存/清除，因此会议进行期间方案不变，不需要会议级方案快照。百炼 provider 补齐最终纪要生成。Compose 仍是未设置管理覆盖时的默认来源。会管 ASR 的 `DIRECT_TOKEN` 继续由 Jigasi 部署配置管理，不进入本功能 UI/API。

**技术栈：**Vue 3、TypeScript、项目现有 Nuxt UI 模式；Spring Boot/Java、PostgreSQL/Flyway；Jigasi 现有 Java 运行时配置客户端；各仓库现有测试工具。

**依据：**`docs/design/admin-console-design.pen`（当前已有修改的设计稿；只能通过 Pencil MCP 查看）；`D:/code/jitsi/ui/docs/superpowers/specs/2026-12-15-admin-bailian-settings-design.md`；字段契约核对记录 `docs/superpowers/plans/2026-12-16-admin-settings-contract-mapping.md`；以及 `cloudmeet-api`、`cloudmeet-jigasi` 当前实现。

## 全局约束

- 在代码中实现设计稿中已画好的卡片，不在 Pencil 中添加卡片或修改设计。
- 保持现有主题、百炼 ASR、千问总结卡片及其当前 API 契约兼容。
- 管理 UI/API 不得新增、显示、存储、返回或获取会管 `DIRECT_TOKEN`。
- 方案只允许 `BAILIAN` 和 `MEETING_MANAGEMENT`；非法值必须拒绝，不能静默切回另一个 provider。
- Compose 配置仍作为管理覆盖的缺省值；清除管理覆盖后恢复 Compose 默认值。部署级 enable 开关仍有效，管理选择不得绕过关闭状态。
- 百炼凭据复用现有 ASR/minutes 配置，不复制出另一套密钥。GET 仅返回密钥是否已配置，不回传密钥；空密钥输入保留原值，清除操作必须显式执行。
- 会管 ASR URL 仅允许 `ws`/`wss`；会管总结/纪要 URL 按现有独立 provider 接受的 `http`/`https` 校验，不套用百炼 minutes 的 HTTPS-only 规则。
- 只要系统中存在任意进行中的视频会议（不论该会议是否启用会议纪要），管理端保存或清除服务方案均拒绝；因此会议运行期间不存在可生效的方案变更，不需要会议级方案快照。
- 百炼 provider 必须支持会中增量总结和最终纪要生成；两者复用现有百炼 API Key、endpoint、model 配置，并映射到既有 `FinalMinutes` 结构。
- 内部 Jigasi 配置接口不得公开到 Gateway 或宿主机发布端口；不返回 `DIRECT_TOKEN`、总结 API Key 等非 Jigasi 所需的秘密。
- 不包含发布、部署或生产环境配置变更。原样保留已有 `.pen` 未提交修改。

## 审查重点

1. **默认值与管理覆盖：**验证 Compose 默认、管理覆盖、清除覆盖三种情形下 API 与 Jigasi 使用一致的有效方案；在 API 与 Jigasi 集成测试中固定。
2. **密钥只写不读：**GET/日志/错误响应不泄露百炼密钥；空输入保留密钥，明确清除才删除；由 API 与 UI 测试覆盖。
3. **会议运行期间禁止改方案：**任意 RUNNING 视频会议都应阻止服务方案 PUT/DELETE，不以会议纪要是否启用为条件；由 API 数据库测试覆盖拒绝行为。
4. **配置错误和部分失败：**URL 不合法或缺少所选方案所需端点时整笔保存失败，不静默回退；由 API/UI 测试覆盖。
5. **Token 排除：**所有管理 DTO、UI 状态及请求均不含 `directToken`；由 API 序列化与前端请求测试覆盖。

---

## 文件范围

### App Web
- `src/api/adminAiSettingsApi.ts`：新增服务方案 DTO 类型和读取/保存/清除方法，保留原 ASR/minutes 方法。
- `src/views/admin/AdminSettingsView.vue`：实现设计稿已有的服务方案卡片，保留现有设置卡片。
- 设置页回归测试：覆盖读写、条件字段、状态提示、错误处理和无 Token。

### CloudMeet API
- `src/main/java/com/jitsimeet/api/admin/AdminAiSettingsController.java`：新增管理员服务方案读写/清除接口。
- `src/main/java/com/jitsimeet/api/admin/`：新增服务方案 DTO/配置服务，复用现有管理授权和审计用户语义。
- `src/main/resources/db/migration/V13__admin_meeting_service_plan.sql`：增加方案与会管端点设置存储；实施前确认迁移版本可用，不修改旧 ASR/minutes 行。
- `src/main/java/com/jitsimeet/api/transcript/`：让新会议处理使用捕获的有效 minutes provider，替换应用启动时永久固定 provider 的方式。
- 内部 Jigasi ASR 配置接口/DTO：返回有效方案及相应非敏感 ASR 配置，不含 Token。
- API 管理设置、provider、会议处理、内部接口和迁移集成测试。

### Jigasi
- `src/main/java/org/jitsi/jigasi/transcription/AsrConfigClient.java`：解析内部 API 返回的有效方案及方案对应配置。
- `src/main/java/org/jitsi/jigasi/TranscriptionGateway.java`：每个新转录会话获取一次配置并选择对应 ASR provider；既有 session 不重载。
- 配置客户端和 gateway/session 测试。

### Task 1：字段契约映射（已完成）

**记录：**`docs/superpowers/plans/2026-12-16-admin-settings-contract-mapping.md`。

- [x] 通过 Pencil MCP 检查系统设置画板字段，不使用文件系统解析 `.pen`。
- [x] 追踪 API DTO/controller/service、Compose defaults、minutes provider 与 Jigasi 配置读取路径。
- [x] 确认缺口：管理 API 目前没有服务方案及会管 ASR/总结/纪要 URL 的读写接口；当前运行时方案来自部署配置。
- [x] 按用户指示将必要的 API/Jigasi 扩展并入本计划，无需另建后端计划。

### Task 2：API 服务方案设置持久化与管理接口

**文件：**
- 修改：`cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AdminAiSettingsController.java`
- 新增/修改：`cloudmeet-api/src/main/java/com/jitsimeet/api/admin/` 下服务方案 DTO 与 service
- 新增：`cloudmeet-api/src/main/resources/db/migration/V13__admin_meeting_service_plan.sql`（先确认版本顺序）
- 测试：API admin settings、service、Flyway/PostgreSQL 集成测试

**接口契约：**
- `GET /admin/system/ai-settings` 保留 `asr`、`minutes`，增加 `servicePlan`：`plan`、`source`、会管 `asrWebSocketUrl`、`summaryUrl`、`minutesUrl` 和配置状态。不得返回任何密钥。
- `PUT /admin/system/ai-settings/service-plan` 保存 `plan: "BAILIAN" | "MEETING_MANAGEMENT"` 及会管 URL。百炼配置复用已有 ASR/minutes 设置；请求中不定义 `directToken`。
- `DELETE /admin/system/ai-settings/service-plan` 清除方案与会管 URL 的管理覆盖，恢复 Compose 配置。
- 保存操作按事务原子提交。`BAILIAN` 方案不要求会管 URL；`MEETING_MANAGEMENT` 方案要求三种 URL 均有效。端点 URL 按全局约束分别校验。
- 方案持久化放在独立 service-plan provider namespace，不扩充或改变既有 `asr`、`minutes` key 语义。
- PUT 与 DELETE 都必须检查是否存在 `meeting.status = 'RUNNING'` 的视频会议；若存在，以 `409 Conflict` 拒绝且不写入任何设置。查询不得依赖会议纪要表或其启用状态。

- [ ] **步骤 1：先编写失败的 API 测试。**覆盖管理员授权、两种合法方案、拒绝非法方案、GET 脱敏与 source、PUT/DELETE 持久化、缺少/非法 URL 拒绝、事务不部分写入、清除后 Compose 回退、无 `directToken` 字段；任意 RUNNING 会议存在时 PUT/DELETE 均返回 409 且不写入，不论是否有会议纪要记录。
- [ ] **步骤 2：运行相关测试，确认失败原因是接口/持久化契约不存在。**
- [ ] **步骤 3：编写 Flyway 迁移测试并新增 V13 迁移。**确认设置数据可按 provider/key 方式保存，旧 ASR/minutes 行保持不变。
- [ ] **步骤 4：实现 DTO、管理路由和配置 service。**GET 仅返回非敏感值及配置状态；管理写入使用现有管理员检查和审计 actor。
- [ ] **步骤 5：运行 API focused tests 与迁移集成测试。**预期：新配置可读写、密钥不回显、旧接口回归通过。

### Task 3：API minutes provider 与会议配置快照

**文件：**
- 修改：`cloudmeet-api/src/main/java/com/jitsimeet/api/transcript/MinutesProviderConfiguration.java`
- 修改：会议创建/分钟 scheduler/finalizer 相关服务，使一次会议处理复用同一个 provider
- 修改：`cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AiProviderSettingsService.java` 或新增有效方案解析服务
- 测试：API provider 选择、会议处理生命周期、summary/final minutes 测试

**接口与行为：**
- 每次处理解析当前有效方案；管理端在任意视频会议 RUNNING 时禁止修改方案，因此会议期间不存在管理端 provider 切换。
- 百炼和会管方案都必须支持阶段总结与最终纪要；百炼最终纪要复用现有百炼 API Key、endpoint、model，并解析为 `FinalMinutes`。
- 部署级 scheduler/finalizer enable 开关继续生效。所选 provider 未配置或不可用时 fail closed，不静默回退另一个 provider。
- 默认方案仍为 Compose `CLOUDMEET_MINUTES_SERVICE_PLAN`，默认 `BAILIAN`；管理 override 优先于默认值。

- [ ] **步骤 1：编写失败测试。**验证默认 BAILIAN、管理方案覆盖、清除回退、MEETING_MANAGEMENT 两个 URL 被采用、百炼/会管均支持阶段总结和最终任务，及百炼最终纪要字段映射和非法响应处理。
- [ ] **步骤 2：运行 minutes provider 与生命周期测试，确认当前启动期选定 bean 无法满足按新会议生效的行为。**
- [ ] **步骤 3：实现按当前有效方案解析 provider。**不在 Spring 启动时永久选定唯一 provider；不为会议表增加方案快照列。运行期间禁止修改由 Task 2 的后端检查保证。
- [ ] **步骤 4：为 `BailianMinutesClient.generateFinal()` 增加百炼 chat completions 调用与 `FinalMinutes` 解析。**覆盖标题、总结、决策、风险、待办；非法响应明确失败。
- [ ] **步骤 5：运行 API provider、scheduler/finalizer、百炼及会管最终纪要测试。**预期：两种方案的增量总结与最终纪要均使用所选 provider。

### Task 4：内部 Jigasi 配置契约与新 session 方案选择

**文件：**
- 修改：`cloudmeet-api/src/main/java/com/jitsimeet/api/admin/dto/InternalAsrConfig.java`
- 修改：内部配置 controller/service
- 修改：`cloudmeet-jigasi/src/main/java/org/jitsi/jigasi/transcription/AsrConfigClient.java`
- 修改：`cloudmeet-jigasi/src/main/java/org/jitsi/jigasi/TranscriptionGateway.java`
- 测试：API internal config、Jigasi config client、gateway/session tests

**接口与行为：**
- 现有 `GET /internal/jigasi/v1/asr-config` 对新建 session 返回 `servicePlan`。
- BAILIAN 返回既有 enabled、apiKey、workspaceId、model 字段；会管方案返回 enabled、asrWebSocketUrl、sampleRate。响应不含 `directToken`。
- 每个新 Jigasi session 只 fetch 一次配置，并按该配置创建 Bailian 或会管 ASR service；已创建 session 不重读、不切换。
- 会管 `DIRECT_TOKEN` 若当前 ASR 服务仍需使用，沿用 Jigasi 本地配置/环境变量读取，不受管理 API 管理；不得记录 token 到日志。
- 配置缺失、方案非法、URL 不合法时 fail closed。

- [ ] **步骤 1：先编写失败测试。**验证 API 按方案返回字段且无 Token/总结密钥；Jigasi 解析两种方案、拒绝缺失配置/非法方案；方案变更只影响之后创建的 session。
- [ ] **步骤 2：运行 API/Jigasi focused tests，确认当前 internal DTO 固定为 Bailian 字段且 gateway 方案来源独立。**
- [ ] **步骤 3：实现内部配置响应与有效方案读取。**保持路由仅供内部网络使用，不新增公网映射。
- [ ] **步骤 4：实现 Jigasi 一次 fetch、按方案构造 ASR service 并固定 session 配置。**不修改 Token 的部署配置机制。
- [ ] **步骤 5：运行 API internal-config tests 和 Jigasi transcription/config tests。**预期：两种方案均选对 provider，active session 稳定，Token 不从 API 返回。

### Task 5：实现设计稿中的服务方案卡片

**文件：**
- 修改：`cloudmeet-app-web/src/api/adminAiSettingsApi.ts`
- 修改：`cloudmeet-app-web/src/views/admin/AdminSettingsView.vue`
- 测试：App Web 设置页相关回归测试

- [ ] **步骤 1：先编写失败的 UI/API 客户端测试。**覆盖卡片渲染、GET 回显、互斥选择、条件字段、PUT/DELETE payload、保存中/成功/错误状态、旧 ASR/minutes 卡片不回归及请求不含 `directToken`。
- [ ] **步骤 2：运行 focused tests，确认缺少服务方案 UI/API client 行为。**
- [ ] **步骤 3：新增与 API 契约一致的 TypeScript 类型和 GET/PUT/DELETE 方法。**不得把密钥放进浏览器存储、URL 或日志。
- [ ] **步骤 4：在现有设置页实现第三张卡片。**按 Pencil 展示百炼/会管选择、各自字段、当前方案/来源状态及保存操作；百炼字段复用现有凭据；不展示或管理 `DIRECT_TOKEN`。有任意进行中会议时禁用保存/清除并展示后端拒绝原因。
- [ ] **步骤 5：运行 UI focused tests、`npm run verify`、类型检查及生产构建。**预期：三张配置卡片均可正常使用，方案状态从 API 读回，错误不会显示为保存成功。

### Task 6：跨仓库最终验证

- [ ] **步骤 1：运行 API admin/provider/meeting lifecycle/migration 相关测试。**
- [ ] **步骤 2：运行 Jigasi config/gateway/transcription session 相关测试。**
- [ ] **步骤 3：运行 App Web `npm run verify` 与生产构建。**
- [ ] **步骤 4：在三个 `main` 工作区分别运行 `git diff --check` 并检查状态/差异；确认原有 `.pen` 修改未被本任务触碰。**
- [ ] **步骤 5：搜索管理 DTO、API 响应、前端 payload/state、日志，确认 `DIRECT_TOKEN` 未进入本功能；报告各仓库测试结果及未执行的部署验证。**

## 计划自检

- 设计稿中的方案选择、百炼字段、会管三种 URL、状态和保存行为均有对应任务。
- 已有管理 API 的真实缺口被列为本计划中的后端实现任务，而非仅做前端假设置。
- API minutes provider 与 Jigasi 新会话消费同一有效方案；有任意进行中视频会议时后端禁止服务方案变更，不需要会议级快照。
- 百炼方案支持会中增量总结及最终纪要生成。
- Compose 缺省、admin override、清除回退、enable gate、URL 校验、密钥只写不读均有测试覆盖。
- `DIRECT_TOKEN` 明确排除；不改设计稿、不发布、不部署。
