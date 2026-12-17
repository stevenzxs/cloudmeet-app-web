# 管理设置服务方案字段与 API 契约映射

日期：2026-12-16

## 结论

本次执行按计划停在 API 契约审批关口，未修改应用代码、API、Jigasi 或 Pencil 设计稿。设计中的方案选择和会管服务端点并无现有管理 API 可读写；如果直接实现可编辑 UI，会产生无法持久化的假设置。需要先明确并批准最小后端契约扩展，再继续实现。

## 字段对照表

| 设计稿字段/操作 | 当前 API 属性或路由 | 运行时使用方 | 可通过管理 API 读写 | 当前 UI 行为建议 |
|---|---|---|---|---|
| 服务方案：阿里百炼 / 会管服务 | `CLOUDMEET_MINUTES_SERVICE_PLAN`；API 启动时由 `MinutesProviderConfiguration` 选择 provider | API 会议总结 provider；Jigasi 另由 `org.jitsi.jigasi.transcription.servicePlan` 或 `CLOUDMEET_MINUTES_SERVICE_PLAN` 环境变量选择 ASR | 否。管理 GET 仅返回 `asr`、`minutes`；无方案 PUT/DELETE | 不可呈现为可保存的设置。若产品仍要求交互，先批准后端方案及 API/Jigasi 运行时语义 |
| 百炼语音识别 API Key | `GET /admin/system/ai-settings` 返回 `asr.secretConfigured`；`PUT /admin/system/ai-settings/asr` 的 `apiKey` 写入；`DELETE .../asr` 清除 override | Jigasi 内部读取有效 ASR 配置 | 是；密钥只写不读 | 现有百炼 ASR 卡片已支持；服务方案卡中的重复字段需确认是同一配置还是独立配置，当前 API 只能表示一份 ASR 配置 |
| 百炼 Workspace ID | 管理 GET 的 `asr.workspaceId`；ASR PUT 的 `workspaceId` | Jigasi ASR 配置 | 是 | 可复用现有 ASR 配置，但不能安全地支持与旧卡片不同的第二份百炼配置 |
| 百炼识别模型 | 管理 GET 的 `asr.model`；ASR PUT 的 `model` | Jigasi ASR 配置 | 是 | 同上：仅有一份全局 ASR 设置，不支持卡片中按方案单独保存 |
| 百炼会中总结/会议纪要 API Key | 管理 GET 的 `minutes.secretConfigured`；`PUT /admin/system/ai-settings/minutes` 的 `apiKey`；`DELETE .../minutes` | 百炼会议总结客户端 | 是；密钥只写不读 | 现有千问会议总结卡片已支持；设计方案卡中的字段只能复用同一份 key |
| 百炼 AI URL | 管理 GET 的 `minutes.endpoint`；minutes PUT 的 `endpoint` | 百炼 minutes 客户端 | 是，但服务端要求 HTTPS 且需要匹配该 provider 的兼容接口用途 | 可复用现有总结 endpoint；不可声称它是独立的第二个 URL 或只需 `/compatible-mode/v1` 前缀就已验证可用 |
| 百炼模型 | 管理 GET 的 `minutes.model`；minutes PUT 的 `model` | 百炼会议总结客户端 | 是 | 可复用现有千问总结模型配置 |
| 会管 ASR WebSocket URL | `MEETING_MANAGEMENT_ASR_WS_URL` / Jigasi 配置项 `org.jitsi.jigasi.transcription.meetingManagement.asrWebSocketUrl` | Jigasi `MeetingManagementAsrConfig` | 否；仅运行配置读取 | 不可作为已保存的管理设置展示/提交 |
| 会管会中总结 URL | Compose `MEETING_MANAGEMENT_SUMMARY_URL` → `app.transcript.minutes.independent-summary-url` | API `IndependentAiClient` | 否；只在 API 启动时读取 | 不可作为已保存的管理设置展示/提交 |
| 会管会议纪要 URL | Compose `MEETING_MANAGEMENT_MINUTES_URL` → `app.transcript.minutes.independent-minutes-url` | API `IndependentAiClient` | 否；只在 API 启动时读取 | 不可作为已保存的管理设置展示/提交 |
| 配置来源/当前方案状态 | 管理 GET 为 `asr.source`、`minutes.source`，分别表示 Compose/admin | API 管理页面 | 仅现有两个 provider 的配置来源可读；无服务方案来源/状态 | 现有来源可复用在原卡片；服务方案状态无对应 API |
| 保存服务方案 | 现有保存路由仅 ASR、minutes 两组 | — | 否 | 需后端契约扩展后才能实现真实保存 |
| 会管 Token / `DIRECT_TOKEN` | Jigasi 仅从 `MEETING_MANAGEMENT_ASR_DIRECT_TOKEN` 或 `sip-communicator.properties` 读取 | 会管直连 ASR | 管理 API 不读取、不返回、不保存 | 不进入本次管理 API/UI 契约；另注意设计稿仍显示“启用 DIRECT_TOKEN 时使用独立服务凭证”，与用户确认的“本次不配置 Token”不一致，需在未来实施前决定是否删除/改成纯说明 |

## 关键源码依据

- `cloudmeet-app-web/src/api/adminAiSettingsApi.ts`：只有 ASR/minutes 两类 view、PUT、DELETE。
- `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AdminAiSettingsController.java`：管理 GET/ASR/minutes PUT/DELETE 与内部 Jigasi ASR GET。
- `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/AiProviderSettingsService.java`：仅从 `asr`/`minutes` provider namespace 读取与写入；minutes endpoint 校验 HTTPS。
- `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/dto/AdminAiSettingsView.java`：顶层只有 `asr`、`minutes`。
- `cloudmeet-api/src/main/java/com/jitsimeet/api/admin/dto/AsrSettingsUpdate.java` / `MinutesSettingsUpdate.java`：没有方案或会管 URL 字段。
- `cloudmeet-api/src/main/java/com/jitsimeet/api/transcript/MinutesProviderConfiguration.java`：API 启动时依 `app.transcript.minutes.service-plan` 选择一个 minutes provider。
- `cloudmeet-api/src/main/java/com/jitsimeet/api/transcript/IndependentAiClient.java` 与 `application.yml`：会管总结/纪要 URL 来源于部署配置，客户端构造时读取。
- `cloudmeet-jigasi/src/main/java/org/jitsi/jigasi/TranscriptionGateway.java`：ASR 方案来源于 Jigasi 配置/环境变量；BAILIAN 才调用 API 内部 ASR 配置。
- `cloudmeet-jigasi/src/main/java/org/jitsi/jigasi/transcription/MeetingManagementAsrConfig.java`：会管 ASR URL、Token、采样率来自 Jigasi 配置/环境变量；本次不应管理 Token。

## 必须先确认的最小后端范围

若要让设计稿第三张卡片真实可用，后续至少需要明确并批准：

1. 一个管理员可读取/保存/清除的服务方案契约，以及方案来源和启用状态如何呈现。
2. 会管 ASR WebSocket URL、总结 URL、会议纪要 URL 的管理持久化与校验。
3. 保存后运行时如何即时获取这些值。当前 API minutes provider 在启动期按环境变量选定，Jigasi 的会管 ASR URL 直接读本地运行配置；这些组件目前没有消费管理端 override 的路径。
4. 方案切换是否必须同时影响 API minutes provider 和 Jigasi ASR、是否仅影响新会议/会话。当前设计文案称“应用于新建会议”，但当前两端配置来源彼此独立，不能由前端选择器单独保证一致。
5. 明确会管部署地址的协议规则。现有 `IndependentAiClient` 接受 HTTP/HTTPS；旧百炼管理 minutes 接口则强制 HTTPS。设计稿中会管 URL 示例包含内网 HTTP，不能直接复用百炼 endpoint 校验。
6. `DIRECT_TOKEN` 明确排除于管理 UI/API；设计稿当前附带的 Token 说明应在用户批准的设计调整中处理，不能由本次擅自改 `.pen`。

以上涉及 API、运行时配置来源与方案切换行为，超出当前已批准的“先核对，确认缺接口后再报最小后端计划”步骤。本次未创建或实施后端扩展计划，等待用户批准具体范围。
