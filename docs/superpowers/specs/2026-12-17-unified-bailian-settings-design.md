# 统一百炼设置设计

## 意图

将阿里百炼 ASR、千问会议总结/纪要和会议服务方案集中在“会议纪要服务方案”卡片中编辑，并通过一次保存提交，消除用户在多张卡片间分散配置的困惑。

## 目标与非目标

- 目标：将方案选择、百炼 ASR 配置（API Key、Workspace ID、模型）、百炼总结配置（API Key、Endpoint、模型）和会管 URL 放进一份统一表单/保存操作。
- 目标：一次请求在 API 数据库事务中原子保存相关配置；验证失败或持久化失败时不能留下部分更新。
- 目标：API Key 仍只写入不回显；GET 仅返回 `secretConfigured` 等配置状态，不返回密钥。
- 目标：ASR 新会话和 minutes 后续请求读取数据库中的有效配置；会管 DIRECT_TOKEN 继续只由 Jigasi 部署侧管理。
- 非目标：让 Jigasi 读取 minutes 凭据；重构 provider 架构；发布或部署。

## 当前证据

- App Web `AdminSettingsView.vue` 当前有独立 ASR、minutes、service-plan 三组 UI 与保存动作。
- API `AiProviderSettingsService` 将设置分别存于 `asr`、`minutes`、`service-plan` provider；已有 GET/PUT/DELETE 和 `admin_ai_provider_setting` 表。
- `getInternalAsrConfig()` 对新转录会话读取有效 ASR/方案配置；`BailianMinutesClient` 通过 `AiProviderSettingsService.getEffectiveMinutes()` 在调用时读取 minutes 配置。
- V13 数据库触发器当前对 `service-plan` provider 的变更阻止正在运行会议。产品语义是全局只有一套 AI/会议纪要服务配置，不是每场会议各自持有一套配置；因此任意会议运行期间，所有 AI 配置均须冻结。

## 契约

- 新增或扩展一个统一保存请求，携带 `plan`、ASR 字段、minutes 字段及可选会管 URL；确切字段复用现有 DTO 属性，密钥字段可省略或空白以保留现有密钥。
- 保存前校验全部字段；成功后一个事务内写入相应 provider namespace。任何校验/数据库错误均整体回滚。
- `GET /admin/system/ai-settings` 的配置读取仍不返回密钥。统一 PUT 仅成功后声明完整配置保存成功。
- 有任意运行中的视频会议时，禁止新增、修改或清除任何 AI 配置，包括 `asr`、`minutes`、`service-plan` 三个 provider namespace。统一保存请求必须在同一事务中检测运行中会议；若存在，则拒绝整个请求且不写入任何字段。旧的独立 PUT/DELETE 端点也必须执行相同限制。检查与写入之间不得存在会议启动竞态；数据库保护应覆盖三个 namespace 的写入和删除。
- ASR 使用内部 Jigasi 配置接口按新会话读取；minutes 使用现有动态 provider 按请求读取。保存后影响后续新会话/请求，不承诺中途重载正在运行的转录会话。

## 方案

1. 推荐：保留已有存储 schema/三个 provider namespace，增加统一事务服务入口和统一 PUT；一次验证后写三个 namespace，并对所有 AI 配置变更保留数据库会议运行期保护。最小兼容改动，现有读取路径保持有效。
2. 新建单一 JSON 配置表/大对象：源头更集中，但需要迁移、双读/回填和回滚策略；超出本需求的最小范围。

选择方案 1：已有存储和运行时读取均可复用，避免引入第二套配置真相。

## UI 行为

- “会议纪要服务方案”卡片包含方案单选、按方案显示的字段和唯一“保存配置”按钮。
- 选择百炼时显示 ASR 与总结两组配置；选择会管时显示三个服务 URL。切换方案不清空未提交表单值。
- 原 ASR 与千问卡片保留为状态/说明展示，移除重复输入框、保存/清除按钮。
- 清除覆盖操作需明确处理：统一保存方案不包含隐式清除；如需回到 Compose 默认，保持显式清除动作并定义为清除整组覆盖，或保留兼容旧接口但不在主流程暴露。实施前测试确认选择的产品行为；默认建议将清除整组配置作为卡片内单独的明确操作。

## 安全、兼容与验证

- 绝不新增 `directToken` 到管理 UI/API/数据库读取 DTO。
- 保留现有单独 PUT/DELETE 路由以兼容当前调用者；主 UI 改用统一 PUT。若弃用旧路由，必须有调用方搜索证据和明确兼容策略。
- 验证覆盖 UI 单提交、API 请求/响应、事务原子性、密钥保留与不回显、运行中会议时三个 namespace 的 PUT/DELETE 均被拒绝且无部分写入、并发会议启动保护、ASR 新会话读取、minutes 动态读取、旧端点兼容及构建测试。
- 仅实现和验证，不包括构建发布、生产部署或线上配置变更。
