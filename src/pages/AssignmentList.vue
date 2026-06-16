<template>
  <div>
    <PageHeader
      :title="userStore.userRole === 'teacher' ? '作业管理' : '我的作业'"
      :description="userStore.userRole === 'teacher' ? '管理课程作业与批改' : '查看和提交课程作业'"
    >
      <template #actions>
        <button
          v-if="userStore.userRole === 'teacher'"
          class="btn-primary flex items-center gap-2"
          @click="router.push('/assignments/new')"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
          创建作业
        </button>
      </template>
    </PageHeader>

    <div class="flex items-center gap-4 mb-6">
      <select v-model="filterCourseId" class="input-field w-48" @change="fetchAssignments">
        <option value="">全部课程</option>
        <option v-for="c in courses" :key="c.id" :value="c.id">{{ c.title }}</option>
      </select>
      <select v-model="filterStatus" class="input-field w-36" @change="fetchAssignments">
        <option value="">全部状态</option>
        <option value="pending">未提交</option>
        <option value="submitted">已提交</option>
        <option value="graded">已批改</option>
      </select>
    </div>

    <div class="card overflow-hidden">
      <table class="w-full">
        <thead>
          <tr class="bg-gray-50 border-b border-gray-100">
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">作业标题</th>
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">所属课程</th>
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">截止时间</th>
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">状态</th>
            <th class="text-right text-sm font-medium text-surface-500 px-5 py-3">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(item, index) in assignments"
            :key="item.id"
            class="border-b border-gray-50 table-row-hover"
            :class="{ 'table-row-even': index % 2 === 1 }"
          >
            <td class="px-5 py-3 text-sm text-surface-600">{{ item.title }}</td>
            <td class="px-5 py-3 text-sm text-surface-400">{{ item.courseName || '-' }}</td>
            <td class="px-5 py-3 text-sm text-surface-400">{{ formatDate(item.deadline) }}</td>
            <td class="px-5 py-3">
              <span class="text-xs px-2 py-0.5 rounded-full" :class="statusClass(item.status)">
                {{ statusText(item.status) }}
              </span>
            </td>
            <td class="px-5 py-3 text-right">
              <button
                class="text-sm text-primary-500 hover:text-primary-600"
                @click="router.push(`/assignments/${item.id}`)"
              >
                {{ actionText(item.status) }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="assignments.length === 0" class="py-8">
        <EmptyState text="暂无作业" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { get } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'


const router = useRouter()
const userStore = useUserStore()

const assignments = ref<any[]>([])
const courses = ref<any[]>([])
const filterCourseId = ref('')
const filterStatus = ref('')

function formatDate(date: string) {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN')
}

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

function actionText(status: string) {
  if (userStore.userRole === 'teacher') {
    return status === 'submitted' ? '批改' : '查看'
  }
  return status === 'pending' ? '提交' : '查看'
}

async function fetchAssignments() {
  try {
    const params = new URLSearchParams()
    if (filterCourseId.value) params.set('courseId', filterCourseId.value)
    if (filterStatus.value) params.set('status', filterStatus.value)
    const res = await get<any>(`/assignments?${params}`)
    assignments.value = res.data?.list || res.data || []
  } catch {
    assignments.value = []
  }
}

async function fetchCourses() {
  try {
    const res = await get<any>('/courses?pageSize=100')
    courses.value = res.data?.list || res.data || []
  } catch {
    courses.value = []
  }
}

onMounted(() => {
  fetchAssignments()
  fetchCourses()
})
</script>
