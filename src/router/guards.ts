import type { Router } from 'vue-router'
import { authActions, authProfile } from '../stores/auth'

export function installRouteGuards(router: Router): void {
  router.beforeEach(async to => {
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
