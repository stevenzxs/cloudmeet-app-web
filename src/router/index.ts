import { createRouter, createWebHistory } from 'vue-router';
import { installRouteGuards } from './guards'

const router = createRouter({
  // base 跟随 vite 的 base（/cm/），保证子路径部署下路由和链接都带前缀
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
    },
    {
      path: '/pending-approval',
      name: 'pending-approval',
      component: () => import('../views/PendingApprovalView.vue'),
    },
    {
      path: '/admin',
      component: () => import('../layouts/AdminLayout.vue'),
      meta: { requiresAdmin: true },
      children: [
        { path: '', redirect: { name: 'admin-dashboard' } },
        {
          path: 'dashboard',
          name: 'admin-dashboard',
          component: () => import('../views/admin/DashboardView.vue'),
          meta: { requiresAdmin: true },
        },
        {
          path: 'users',
          name: 'admin-users',
          component: () => import('../views/AdminUsersView.vue'),
          meta: { requiresAdmin: true },
        },
        {
          path: 'ops',
          name: 'admin-ops',
          component: () => import('../views/admin/AdminOpsView.vue'),
          meta: { requiresAdmin: true },
        },
        {
          path: 'settings',
          name: 'admin-settings',
          component: () => import('../views/admin/AdminSettingsView.vue'),
          meta: { requiresAdmin: true },
        },
      ],
    },
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/invite',
      name: 'invite',
      component: () => import('../views/InviteView.vue'),
    },
    {
      path: '/desktop',
      name: 'desktop-home',
      component: () => import('../views/DesktopHomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/meeting/:roomName',
      name: 'meeting',
      component: () => import('../views/MeetingView.vue'),
      meta: { requiresAuth: true },
      // 通用邀请页回落到 Web 入会时，会把主题放在 query 中供会议页展示。
      props: (route) => ({
        roomName: route.params.roomName,
        subject: typeof route.query.subject === 'string' ? route.query.subject : '',
        inviteJoin: route.query.inviteJoin === '1',
      }),
    },
    {
      path: '/mobile',
      name: 'mobile-meeting',
      component: () => import('../views/MobileMeetingView.vue'),
      meta: { requiresAuth: true },
      props: (route) => ({
        roomName: typeof route.query.room === 'string' ? route.query.room : '',
        subject: typeof route.query.subject === 'string' ? route.query.subject : '',
      }),
    },
    {
      // 桌面壳独立会议窗口专用页：与 Web 会议页完全分离，无返回/会议号/状态标签
      path: '/desktop/meeting/:roomName',
      name: 'desktop-meeting',
      component: () => import('../views/DesktopMeetingView.vue'),
      meta: { requiresAuth: true },
      props: (route) => ({
        roomName: route.params.roomName,
        subject: typeof route.query.subject === 'string' ? route.query.subject : '',
      }),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
});

installRouteGuards(router)

export default router;
