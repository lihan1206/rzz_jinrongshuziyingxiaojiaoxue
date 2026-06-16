<template>
  <div>
    <PageHeader title="首页" description="数据看板" />

    <div class="grid grid-cols-4 gap-4 mb-6">
      <StatCard
        v-for="stat in stats"
        :key="stat.title"
        :title="stat.title"
        :value="stat.value"
        :icon-svg="stat.iconSvg"
        :bar-color="stat.barColor"
      />
    </div>

    <div class="grid grid-cols-3 gap-6">
      <div class="col-span-2">
        <div class="card p-5 mb-6">
          <h3 class="text-base font-semibold text-surface-600 mb-4">
            {{ userStore.userRole === 'student' ? '学习进度' : '教学进度' }}
          </h3>
          <div v-if="progressList.length === 0" class="text-sm text-surface-400 py-4">暂无进度数据</div>
          <div v-for="item in progressList" :key="item.name" class="mb-4 last:mb-0">
            <div class="flex justify-between text-sm mb-1.5">
              <span class="text-surface-500">{{ item.name }}</span>
              <span class="text-surface-400">{{ item.progress }}%</span>
            </div>
            <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                class="h-full bg-accent-300 rounded-full transition-all duration-500"
                :style="{ width: item.progress + '%' }"
              />
            </div>
          </div>
        </div>

        <div class="card p-5">
          <h3 class="text-base font-semibold text-surface-600 mb-4">实训成绩趋势</h3>
          <div class="flex items-end gap-3 h-40">
            <div v-for="(bar, i) in trendBars" :key="i" class="flex-1 flex flex-col items-center">
              <div
                class="w-full rounded-t transition-all duration-500"
                :class="i === trendBars.length - 1 ? 'bg-accent-300' : 'bg-primary-200'"
                :style="{ height: bar.height + '%' }"
              />
              <span class="text-xs text-surface-400 mt-2">{{ bar.label }}</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="card p-5">
          <h3 class="text-base font-semibold text-surface-600 mb-4">最近作业</h3>
          <div v-if="recentAssignments.length === 0" class="text-sm text-surface-400 py-4">暂无作业</div>
          <div
            v-for="item in recentAssignments"
            :key="item.id"
            class="flex items-center justify-between py-3 border-b border-gray-50 last:border-0"
          >
            <div class="min-w-0 flex-1">
              <div class="text-sm text-surface-600 truncate">{{ item.title }}</div>
              <div class="text-xs text-surface-400 mt-0.5">{{ item.course }}</div>
            </div>
            <span
              class="text-xs px-2 py-0.5 rounded-full ml-3 flex-shrink-0"
              :class="statusClass(item.status)"
            >
              {{ statusText(item.status) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { get } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'
import StatCard from '@/components/StatCard.vue'

const userStore = useUserStore()

const overview = ref<Record<string, number>>({})
const progressList = ref<{ name: string; progress: number }[]>([])
const recentAssignments = ref<{ id: number; title: string; course: string; status: string }[]>([])
const trendData = ref<{ label: string; score: number }[]>([])

const icons = {
  book: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  clipboard: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>',
  chart: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></svg>',
  users: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  graduation: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
  layers: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>',
  fileCheck: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/></svg>',
}

const stats = computed(() => {
  const role = userStore.userRole
  if (role === 'student') {
    return [
      { title: '已学课程', value: overview.value.courseCount || 0, iconSvg: icons.book, barColor: 'bg-primary-500' },
      { title: '待完成作业', value: overview.value.pendingAssignments || 0, iconSvg: icons.clipboard, barColor: 'bg-accent-300' },
      { title: '平均成绩', value: overview.value.avgScore || 0, iconSvg: icons.chart, barColor: 'bg-green-500' },
      { title: '实训次数', value: overview.value.simulationCount || 0, iconSvg: icons.graduation, barColor: 'bg-purple-500' },
    ]
  }
  if (role === 'teacher') {
    return [
      { title: '学生总数', value: overview.value.studentCount || 0, iconSvg: icons.users, barColor: 'bg-primary-500' },
      { title: '课程数', value: overview.value.courseCount || 0, iconSvg: icons.book, barColor: 'bg-accent-300' },
      { title: '待批改', value: overview.value.pendingGrading || 0, iconSvg: icons.fileCheck, barColor: 'bg-orange-500' },
      { title: '平均成绩', value: overview.value.avgScore || 0, iconSvg: icons.chart, barColor: 'bg-green-500' },
    ]
  }
  return [
    { title: '用户总数', value: overview.value.userCount || 0, iconSvg: icons.users, barColor: 'bg-primary-500' },
    { title: '课程总数', value: overview.value.courseCount || 0, iconSvg: icons.book, barColor: 'bg-accent-300' },
    { title: '作业总数', value: overview.value.assignmentCount || 0, iconSvg: icons.clipboard, barColor: 'bg-orange-500' },
    { title: '实训总数', value: overview.value.simulationCount || 0, iconSvg: icons.layers, barColor: 'bg-purple-500' },
  ]
})

const trendBars = computed(() => {
  if (trendData.value.length === 0) {
    return [
      { label: '1月', height: 30 },
      { label: '2月', height: 45 },
      { label: '3月', height: 55 },
      { label: '4月', height: 40 },
      { label: '5月', height: 70 },
      { label: '6月', height: 85 },
    ]
  }
  const max = Math.max(...trendData.value.map(d => d.score), 1)
  return trendData.value.map(d => ({
    label: d.label,
    height: (d.score / max) * 100,
  }))
})

function statusClass(status: string) {
  const map: Record<string, string> = {
    pending: 'bg-yellow-50 text-yellow-600',
    submitted: 'bg-blue-50 text-blue-600',
    graded: 'bg-green-50 text-green-600',
  }
  return map[status] || 'bg-gray-50 text-gray-600'
}

function statusText(status: string) {
  const map: Record<string, string> = {
    pending: '未提交',
    submitted: '已提交',
    graded: '已批改',
  }
  return map[status] || status
}

onMounted(async () => {
  try {
    const res = await get('/dashboard/overview')
    overview.value = res.data as Record<string, number>
  } catch {
    overview.value = {}
  }

  try {
    const res = await get<{ name: string; progress: number }[]>('/dashboard/learning')
    progressList.value = res.data || []
  } catch {
    progressList.value = []
  }

  try {
    const res = await get<{ label: string; score: number }[]>('/dashboard/training')
    trendData.value = res.data || []
  } catch {
    trendData.value = []
  }

  try {
    const res = await get<any>('/assignments?pageSize=5')
    const list = res.data?.list || res.data || []
    recentAssignments.value = list.map((a: any) => {
      let status = 'pending'
      if (a.submissions && a.submissions.length > 0) {
        status = a.submissions[0].score != null ? 'graded' : 'submitted'
      }
      return { id: a.id, title: a.title, course: a.courseTitle || '', status }
    })
  } catch {
    recentAssignments.value = []
  }
})
</script>
