# Android 浏览器网页入会设计

## 意图

修复 Android Chrome 打开 CloudMeet 邀请链接并选择“打开网页端加入”后，Jitsi iframe 显示“Video chat isn't available on mobile”且 CloudMeet 外层持续显示“正在进入会议…”的问题。目标是让邀请用户可以留在 Android 浏览器内加入会议。

## 当前证据

- Android Chrome 使用真实邀请链接时，CloudMeet 登录态、`join-check` 和 Jitsi External API 均成功；会议号和昵称正确。
- Jitsi iframe 与 CloudMeet 同源并加载成功，但移动浏览器下显示 Jitsi 的 `NoMobileApp` 页面。
- 同一设备和会议使用桌面 User-Agent 对照后可进入会议，定位为 Jitsi 的移动浏览器分支，而非业务认证或媒体网络问题。
- `jitsi-meet-web/src/components/JitsiFrame.vue` 传入 `interfaceConfigOverwrite.MOBILE_APP_PROMO: false`。Jitsi `react/features/deep-linking/functions.web.ts` 在移动浏览器下据此选择 `NoMobileApp`；启用该选项则会呈现含“在浏览器加入”操作的移动页。

## 目标与非目标

- 目标：Android 浏览器按邀请流程可选择浏览器入会，并在 Jitsi iframe 中真正进入会议。
- 目标：对 `MOBILE_APP_PROMO` 覆盖行为增加回归验证，避免再次关闭移动网页入会入口。
- 非目标：修改 Jitsi `web` 镜像、认证/会议 API、会议数据或其他服务；修改 Android 客户端；绕过真实设备 User-Agent。
- 非目标：清理或重置设备登录状态。

## 方案

1. **推荐：仅启用 app-web 的 Jitsi 移动页入口。** 将 `MOBILE_APP_PROMO` 从 `false` 改为 `true`，让 Jitsi 提供其已有的“在浏览器加入”路径；加入已有测试并在 Android 设备复验。改动小、复用上游流程。
2. **修改 Jitsi web 的移动端深链逻辑。** 直接改变 Jitsi 共享前端行为，影响范围更大，可能波及其他嵌入者和客户端，本次不选。

## 交付与约束

- 产品变更限于 `jitsi-meet-web`，按 CloudMeet 单服务流程构建、发布和部署 `app-web`；不更新 `web` 或全栈。
- 发布前检查产物配置、源提交和 TLS/origin 证据；部署只重建目标实例的 `app-web`。
- 验收：设备上邀请链接先呈现可用的浏览器加入入口；点击后 iframe 不再显示移动端拒绝页，Jitsi 发出入会事件并显示会议 UI；桌面端现有入会行为不回归。

## 实施者决定

- 采用 Jitsi 已有移动端“在浏览器加入”入口，不自制替代页面。
- 只改变 `MOBILE_APP_PROMO` 覆盖值及必要的回归测试。
