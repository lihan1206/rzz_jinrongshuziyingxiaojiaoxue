import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/Login.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/',
    component: () => import('@/components/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/pages/Dashboard.vue'),
        meta: { title: '首页' },
      },
      {
        path: 'courses',
        name: 'courses',
        component: () => import('@/pages/CourseList.vue'),
        meta: { title: '课程中心' },
      },
      {
        path: 'courses/:id',
        name: 'courseDetail',
        component: () => import('@/pages/CourseDetail.vue'),
        meta: { title: '课程详情' },
      },
      {
        path: 'courses/:id/edit',
        name: 'courseEdit',
        component: () => import('@/pages/CourseForm.vue'),
        meta: { title: '编辑课程', roles: ['teacher', 'admin'] },
      },
      {
        path: 'courses/new',
        name: 'courseNew',
        component: () => import('@/pages/CourseForm.vue'),
        meta: { title: '创建课程', roles: ['teacher', 'admin'] },
      },
      {
        path: 'simulation/promotion',
        name: 'simulationPromotion',
        component: () => import('@/pages/SimulationPromotion.vue'),
        meta: { title: '理财推广实训', roles: ['student'] },
      },
      {
        path: 'simulation/content',
        name: 'simulationContent',
        component: () => import('@/pages/SimulationContent.vue'),
        meta: { title: '内容创作实训', roles: ['student'] },
      },
      {
        path: 'simulation/advertising',
        name: 'simulationAdvertising',
        component: () => import('@/pages/SimulationAdvertising.vue'),
        meta: { title: '广告投放实训', roles: ['student'] },
      },
      {
        path: 'assignments',
        name: 'assignments',
        component: () => import('@/pages/AssignmentList.vue'),
        meta: { title: '作业列表' },
      },
      {
        path: 'assignments/:id',
        name: 'assignmentDetail',
        component: () => import('@/pages/AssignmentDetail.vue'),
        meta: { title: '作业详情' },
      },
      {
        path: 'assignments/new',
        name: 'assignmentNew',
        component: () => import('@/pages/AssignmentForm.vue'),
        meta: { title: '创建作业', roles: ['teacher'] },
      },
      {
        path: 'grades',
        name: 'grades',
        component: () => import('@/pages/Grades.vue'),
        meta: { title: '成绩总览' },
      },
      {
        path: 'admin/users',
        name: 'userManage',
        component: () => import('@/pages/UserManage.vue'),
        meta: { title: '用户管理', roles: ['admin'] },
      },
      {
        path: 'admin/settings',
        name: 'settings',
        component: () => import('@/pages/Settings.vue'),
        meta: { title: '系统配置', roles: ['admin'] },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const userStore = useUserStore()

  if (to.meta.requiresAuth === false) {
    if (userStore.isLoggedIn && to.name === 'login') {
      next('/dashboard')
      return
    }
    next()
    return
  }

  if (!userStore.isLoggedIn) {
    next('/login')
    return
  }

  const requiredRoles = to.meta.roles as string[] | undefined
  if (requiredRoles && !requiredRoles.includes(userStore.userRole)) {
    next('/dashboard')
    return
  }

  next()
})

export default router
