# 云纪要转写触发实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 主持人开启/暂停云纪要时，将 CloudMeet 状态与 Jitsi 实际转写状态可靠同步。

**Architecture:** 在 `MeetingStage.vue` 复用现有 `JitsiMeetExternalAPI`，通过 `transcribingStatusChanged({ on })` 确认 ON/OFF，再提交现有纪要状态 API。仅在会议页实现，不变更后端或部署。

**Tech Stack:** Vue 3、TypeScript、Jitsi Meet External API、项目现有测试工具。

**Spec:** `docs/superpowers/specs/2026-12-11-cloud-minutes-transcription-trigger-design.md`

## Global Constraints

- 不修改服务端、Jitsi 源码、服务器配置或部署。
- API 状态只在 Jitsi 转写状态确认后更新。
- 启停等待有明确超时；失败时不显示成功状态。
- 保留主持人鉴权、告知流程及现有 `IDLE`/`PAUSED` 状态语义。

## Review Focus

- Jitsi API 不存在/会议不再 joined：拒绝启动并显示错误。
- ON/OFF 事件未到达：超时且不得更新 API 状态。
- 启动后 API 写入失败：重新拉取状态，避免 UI 本地状态漂移。
- 连续点击/并发启停：busy 锁阻止重复请求。
- 非主持人或告知未完成：保持现有禁止开启行为。

---

### Task 1: 追踪并实现 Jitsi 转写状态确认

**Files:**
- Modify: `src/components/MeetingStage.vue`
- Test: `tests` 下新增针对纪要启停流程的测试，遵循仓库现有 Vue 测试约定（先检查现有测试配置与组件测试模式）。

**Interfaces:**
- Consumes: `jitsiApi.value`, `minutesControlsVisible`, `hostKey`, `setMeetingSummaryEnabled`, `refreshMinutes`。
- Produces: 在组件内部等待转写状态目标值的 helper；开启/暂停只有收到对应 Jitsi 状态变更后才提交 API 状态。

- [ ] **Step 1: 检查现有测试工具及 Jitsi External API 命令/事件类型**，明确事件名、命令参数和测试运行命令；不得假设未实现的事件。
- [ ] **Step 2: 写失败测试**：覆盖确认 ON 后更新 API、ON 超时不更新、确认 OFF 后暂停、API 写入失败后重新读取状态、并发点击被阻止。
- [ ] **Step 3: 运行目标测试确认失败**，记录实际失败原因。
- [ ] **Step 4: 在 `MeetingStage.vue` 实现有超时的状态事件等待器**：先注册 listener，再发 External API 命令；状态事件匹配目标时清理 listener/timer 并 resolve，超时 reject；所有路径均清理监听器。
- [ ] **Step 5: 更新 `toggleMinutesSummary()`**：校验会议仍 joined 且主持人权限有效；按开启/暂停请求对应 Jitsi 转写状态；收到确认后调用现有 API 更新；失败时设置明确错误并调用 `refreshMinutes()` 纠正 UI。
- [ ] **Step 6: 运行目标测试确认通过**，再运行仓库 lint/typecheck 与构建脚本。
- [ ] **Step 7: 检查 diff**，确认只涉及本设计的组件、测试和文档，不改线上状态；不自动提交。
