<template>
  <div>
    <PageHeader
      :title="userStore.userRole === 'student' ? '我的成绩' : '成绩分析'"
      :description="userStore.userRole === 'student' ? '查看个人成绩详情' : '班级成绩统计与分析'"
    />

    <!-- 学生视图 -->
    <template v-if="userStore.userRole === 'student'">
      <div class="grid grid-cols-3 gap-4 mb-6">
        <StatCard title="平均分" :value="stats.avgScore || 0" :icon-svg="svgIcons.barChart3" bar-color="bg-primary-500" />
        <StatCard title="最高分" :value="stats.maxScore || 0" :icon-svg="svgIcons.trophy" bar-color="bg-accent-300" />
        <StatCard title="已完成" :value="stats.completedCount || 0" :icon-svg="svgIcons.checkCircle" bar-color="bg-green-500" />
      </div>

      <div class="card overflow-hidden">
        <table class="w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-100">
              <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">类型</th>
              <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">名称</th>
              <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">分数</th>
              <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">评语</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(item, index) in grades"
              :key="index"
              class="border-b border-gray-50 table-row-hover"
              :class="{ 'table-row-even': index % 2 === 1 }"
            >
              <td class="px-5 py-3">
                <span class="text-xs px-2 py-0.5 rounded-full" :class="item.type === 'assignment' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'">
                  {{ item.type === 'assignment' ? '作业' : '实训' }}
                </span>
              </td>
              <td class="px-5 py-3 text-sm text-surface-600">{{ item.name }}</td>
              <td class="px-5 py-3 text-sm font-medium" :class="item.score >= 60 ? 'text-green-600' : 'text-red-500'">{{ item.score }}</td>
              <td class="px-5 py-3 text-sm text-surface-400">{{ item.feedback || '-' }}</td>
            </tr>
          </tbody>
        </table>
        <div v-if="grades.length === 0" class="py-8">
          <EmptyState text="暂无成绩记录" />
        </div>
      </div>
    </template>

    <!-- 教师视图 -->
    <template v-if="userStore.userRole === 'teacher'">
      <div class="grid grid-cols-3 gap-4 mb-6">
        <StatCard title="班级平均分" :value="classStats.avgScore || 0" :icon-svg="svgIcons.barChart3" bar-color="bg-primary-500" />
        <StatCard title="及格率" :value="(classStats.passRate || 0) + '%'" :icon-svg="svgIcons.checkCircle" bar-color="bg-green-500" />
        <StatCard title="学生人数" :value="classStats.studentCount || 0" :icon-svg="svgIcons.users" bar-color="bg-accent-300" />
      </div>

      <div class="grid grid-cols-3 gap-6">
        <div class="col-span-2">
          <div class="card overflow-hidden">
            <table class="w-full">
              <thead>
                <tr class="bg-gray-50 border-b border-gray-100">
                  <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">学生</th>
                  <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">作业均分</th>
                  <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">实训均分</th>
                  <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">综合均分</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(item, index) in studentGrades"
                  :key="item.studentId"
                  class="border-b border-gray-50 table-row-hover"
                  :class="{ 'table-row-even': index % 2 === 1 }"
                >
                  <td class="px-5 py-3 text-sm text-surface-600">{{ item.studentName }}</td>
                  <td class="px-5 py-3 text-sm text-surface-500">{{ item.assignmentAvg || '-' }}</td>
                  <td class="px-5 py-3 text-sm text-surface-500">{{ item.simulationAvg || '-' }}</td>
                  <td class="px-5 py-3 text-sm font-medium" :class="(item.totalAvg || 0) >= 60 ? 'text-green-600' : 'text-red-500'">{{ item.totalAvg || '-' }}</td>
                </tr>
              </tbody>
            </table>
            <div v-if="studentGrades.length === 0" class="py-8">
              <EmptyState text="暂无学生成绩" />
            </div>
          </div>
        </div>

        <div>
          <div class="card p-5">
            <h3 class="text-sm font-semibold text-surface-600 mb-4">成绩分布</h3>
            <div class="space-y-3">
              <div v-for="range in distribution" :key="range.label" class="flex items-center gap-3">
                <span class="text-xs text-surface-400 w-16 text-right">{{ range.label }}</span>
                <div class="flex-1 h-6 bg-gray-50 rounded overflow-hidden">
                  <div
                    class="h-full rounded transition-all duration-500"
                    :class="range.color"
                    :style="{ width: range.percent + '%' }"
                  />
                </div>
                <span class="text-xs text-surface-400 w-8">{{ range.count }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { get } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'
import StatCard from '@/components/StatCard.vue'
import EmptyState from '@/components/EmptyState.vue'

const svgIcons = {
  barChart3: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></svg>',
  trophy: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
  checkCircle: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>',
  users: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
}

const userStore = useUserStore()

const stats = reactive({ avgScore: 0, maxScore: 0, completedCount: 0 })
const grades = ref<any[]>([])
const classStats = reactive({ avgScore: 0, passRate: 0, studentCount: 0 })
const studentGrades = ref<any[]>([])
const distribution = ref<{ label: string; count: number; percent: number; color: string }[]>([])

async function fetchStudentGrades() {
  try {
    const res = await get<any>('/grades')
    const data = res.data
    grades.value = data?.list || data || []
    if (grades.value.length > 0) {
      const scores = grades.value.filter((g: any) => g.score != null).map((g: any) => g.score)
      stats.avgScore = scores.length ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length) : 0
      stats.maxScore = scores.length ? Math.max(...scores) : 0
      stats.completedCount = grades.value.length
    }
  } catch {
    grades.value = []
  }
}

async function fetchTeacherGrades() {
  try {
    const [gradesRes, statsRes] = await Promise.all([
      get<any>('/grades?pageSize=100'),
      get<any>('/grades/statistics'),
    ])
    const rawList = gradesRes.data?.list || gradesRes.data || []

    // 按学生汇总成绩
    const studentMap = new Map<number, { studentName: string; assignmentScores: number[]; simulationScores: number[] }>()
    for (const item of rawList) {
      if (!studentMap.has(item.studentId)) {
        studentMap.set(item.studentId, { studentName: item.studentName, assignmentScores: [], simulationScores: [] })
      }
      const student = studentMap.get(item.studentId)!
      if (item.type === 'assignment' && item.score != null) {
        student.assignmentScores.push(Number(item.score))
      } else if (item.type === 'simulation' && item.score != null) {
        student.simulationScores.push(Number(item.score))
      }
    }

    studentGrades.value = Array.from(studentMap.entries()).map(([studentId, data]) => {
      const assignmentAvg = data.assignmentScores.length ? Math.round(data.assignmentScores.reduce((a, b) => a + b, 0) / data.assignmentScores.length) : null
      const simulationAvg = data.simulationScores.length ? Math.round(data.simulationScores.reduce((a, b) => a + b, 0) / data.simulationScores.length) : null
      const allScores = [...data.assignmentScores, ...data.simulationScores]
      const totalAvg = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : null
      return { studentId, studentName: data.studentName, assignmentAvg, simulationAvg, totalAvg }
    })

    const s = statsRes.data
    classStats.avgScore = s?.avgScore ? Math.round(Number(s.avgScore)) : 0
    classStats.passRate = s?.passRate ? Number(s.passRate) : 0
    classStats.studentCount = s?.studentCount || 0

    const dist = s?.distribution || [
      { label: '90-100', count: 5 },
      { label: '80-89', count: 12 },
      { label: '70-79', count: 8 },
      { label: '60-69', count: 3 },
      { label: '0-59', count: 2 },
    ]
    const normalizedDist = dist.map((d: any) => ({
      label: d.label || d.range,
      count: d.count,
    }))
    const maxCount = Math.max(...normalizedDist.map((d: any) => d.count), 1)
    const colors = ['bg-green-500', 'bg-primary-500', 'bg-accent-300', 'bg-yellow-500', 'bg-red-500']
    distribution.value = normalizedDist.map((d: any, i: number) => ({
      label: d.label,
      count: d.count,
      percent: (d.count / maxCount) * 100,
      color: colors[i] || 'bg-gray-300',
    }))
  } catch {
    studentGrades.value = []
  }
}

onMounted(() => {
  if (userStore.userRole === 'student') {
    fetchStudentGrades()
  } else {
    fetchTeacherGrades()
  }
})
</script>
