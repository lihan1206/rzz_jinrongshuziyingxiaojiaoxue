<template>
  <div class="flex h-screen overflow-hidden">
    <aside class="w-[220px] bg-primary-500 flex flex-col flex-shrink-0">
      <div class="px-5 py-6 border-b border-primary-400">
        <h1 class="text-white text-base font-semibold leading-tight">金融数字营销</h1>
        <h1 class="text-white text-base font-semibold leading-tight">教学实训系统</h1>
      </div>

      <nav class="flex-1 py-4 overflow-y-auto">
        <template v-for="group in menuGroups" :key="group.label">
          <div v-if="group.label" class="px-5 pt-4 pb-2">
            <span class="text-primary-200 text-xs uppercase tracking-wider">{{ group.label }}</span>
          </div>
          <router-link
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="flex items-center px-5 py-2.5 text-sm text-white/80 hover:text-white hover:bg-primary-400 transition-colors duration-150"
            :class="{ 'bg-primary-600 text-white border-l-[3px] border-accent-300': isActive(item.path) }"
          >
            <span class="w-4 h-4 mr-3 flex-shrink-0" v-html="item.iconSvg" />
            <span>{{ item.title }}</span>
          </router-link>
        </template>
      </nav>

      <div class="px-5 py-4 border-t border-primary-400">
        <div class="flex items-center mb-3">
          <div class="w-8 h-8 rounded-full bg-accent-300 flex items-center justify-center text-white text-sm font-medium">
            {{ userStore.user?.realName?.charAt(0) || 'U' }}
          </div>
          <div class="ml-3 overflow-hidden">
            <div class="text-white text-sm font-medium truncate">{{ userStore.user?.realName }}</div>
            <div class="text-primary-200 text-xs">{{ roleLabel }}</div>
          </div>
        </div>
        <button
          class="flex items-center text-primary-200 hover:text-white text-sm transition-colors duration-150"
          @click="handleLogout"
        >
          <span class="w-4 h-4 mr-2 inline-flex flex-shrink-0"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg></span>
          退出登录
        </button>
      </div>
    </aside>

    <div class="flex-1 flex flex-col overflow-hidden">
      <header class="h-14 bg-white border-b border-gray-200 flex items-center px-6 flex-shrink-0">
        <nav class="flex items-center text-sm">
          <router-link to="/dashboard" class="text-gray-400 hover:text-primary-500">首页</router-link>
          <template v-for="(crumb, index) in breadcrumbs" :key="index">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 mx-2 text-gray-300"><path d="m9 18 6-6-6-6"/></svg>
            <span v-if="index === breadcrumbs.length - 1" class="text-surface-600 font-medium">{{ crumb.title }}</span>
            <router-link v-else :to="crumb.path" class="text-gray-400 hover:text-primary-500">{{ crumb.title }}</router-link>
          </template>
        </nav>
      </header>

      <main class="flex-1 overflow-y-auto p-6 bg-surface-50">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'


const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const roleLabel = computed(() => {
  const map: Record<string, string> = { student: '学生', teacher: '教师', admin: '管理员' }
  return map[userStore.userRole] || ''
})

interface MenuItem {
  path: string
  title: string
  iconSvg: string
}

interface MenuGroup {
  label: string
  items: MenuItem[]
}

const svgIcons: Record<string, string> = {
  dashboard: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>',
  book: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  trending: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
  pen: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
  megaphone: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
  clipboard: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>',
  chart: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></svg>',
  users: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  settings: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
}

const menuGroups = computed<MenuGroup[]>(() => {
  const role = userStore.userRole
  const groups: MenuGroup[] = [
    {
      label: '',
      items: [
        { path: '/dashboard', title: '首页', iconSvg: svgIcons.dashboard },
        { path: '/courses', title: '课程中心', iconSvg: svgIcons.book },
      ],
    },
  ]

  if (role === 'student') {
    groups.push({
      label: '实训中心',
      items: [
        { path: '/simulation/promotion', title: '理财推广', iconSvg: svgIcons.trending },
        { path: '/simulation/content', title: '内容创作', iconSvg: svgIcons.pen },
        { path: '/simulation/advertising', title: '广告投放', iconSvg: svgIcons.megaphone },
      ],
    })
    groups.push({
      label: '',
      items: [
        { path: '/assignments', title: '我的作业', iconSvg: svgIcons.clipboard },
        { path: '/grades', title: '我的成绩', iconSvg: svgIcons.chart },
      ],
    })
  }

  if (role === 'teacher') {
    groups.push({
      label: '',
      items: [
        { path: '/assignments', title: '作业管理', iconSvg: svgIcons.clipboard },
        { path: '/grades', title: '成绩分析', iconSvg: svgIcons.chart },
      ],
    })
  }

  if (role === 'admin') {
    groups.push({
      label: '系统管理',
      items: [
        { path: '/admin/users', title: '用户管理', iconSvg: svgIcons.users },
        { path: '/admin/settings', title: '系统配置', iconSvg: svgIcons.settings },
      ],
    })
  }

  return groups
})

const breadcrumbs = computed(() => {
  const crumbs: { title: string; path: string }[] = []
  const matched = route.matched
  if (matched.length > 1) {
    for (let i = 1; i < matched.length; i++) {
      const r = matched[i]
      if (r.meta.title) {
        crumbs.push({ title: r.meta.title as string, path: r.path })
      }
    }
  }
  if (crumbs.length === 0 && route.meta.title) {
    crumbs.push({ title: route.meta.title as string, path: route.path })
  }
  return crumbs
})

function isActive(path: string) {
  return route.path === path || route.path.startsWith(path + '/')
}

function handleLogout() {
  userStore.logout()
  router.push('/login')
}
</script>
