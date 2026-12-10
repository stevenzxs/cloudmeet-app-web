/**
 * 检测当前是否运行在移动端浏览器（手机/平板）。
 *
 * 桌面网页版会议页（/meeting/:roomName）没有移动端适配，手机直接访问会卡在
 * "正在进入会议"遮罩。路由守卫用它把手机/平板访问重定向到专用的 /mobile
 * 入会流程；桌面浏览器与桌面壳（Electron）的 UA 不命中该模式，行为不变。
 */
const MOBILE_UA_PATTERN = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i

export function isMobileBrowser(userAgent?: string): boolean {
  const ua = userAgent ?? (typeof navigator === 'undefined' ? '' : navigator.userAgent)
  return MOBILE_UA_PATTERN.test(ua)
}
