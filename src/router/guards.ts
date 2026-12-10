import type { Router } from 'vue-router'
import { authActions, authProfile } from '../stores/auth'
import { isMobileBrowser } from '../utils/mobileBrowser'

export function installRouteGuards(router: Router): void {
  router.beforeEach(async to => {
    // 手机/平板浏览器访问桌面网页版会议页时，改走移动端专用入会流程（/mobile）。
    // 桌面会议页未做移动端适配，会直接卡在"正在进入会议"遮罩；/mobile 的登录
    // 重定向与昵称缓存逻辑由既有移动端流程处理。
    if (to.name === 'meeting' && isMobileBrowser()) {
      return {
        name: 'mobile-meeting',
        query: {
          room: String(to.params.roomName ?? ''),
          subject: typeof to.query.subject === 'string' ? to.query.subject : '',
        },
      }
    }
    if (to.name === 'login') {
      const profile = authProfile.value ?? await authActions.refreshCurrentUser()
      if (profile?.status === 'APPROVED') return { name: 'home' }
      return true
    }
    if (!to.meta.requiresAuth && !to.meta.requiresAdmin) return true
    const profile = authProfile.value ?? await authActions.refreshCurrentUser()
    if (profile?.status === 'APPROVED' && (!to.meta.requiresAdmin || profile.role === 'ADMIN')) return true
    if (profile?.status === 'APPROVED') return { name: 'home' }
    if (profile?.status === 'PENDING') return { name: 'pending-approval' }
    return { name: 'login', query: { redirect: to.fullPath } }
  })
}
