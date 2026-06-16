<template>
  <div>
    <PageHeader title="课程中心" description="浏览和学习金融数字营销课程">
      <template #actions>
        <button
          v-if="userStore.userRole === 'teacher' || userStore.userRole === 'admin'"
          class="btn-primary flex items-center gap-2"
          @click="router.push('/courses/new')"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
          创建课程
        </button>
      </template>
    </PageHeader>

    <div class="flex items-center gap-4 mb-6">
      <div class="relative flex-1 max-w-md">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-300"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input
          v-model="keyword"
          placeholder="搜索课程..."
          class="input-field pl-10"
          @input="handleSearch"
        />
      </div>
      <select v-model="category" class="input-field w-40" @change="fetchCourses">
        <option value="">全部分类</option>
        <option value="理财基础">理财基础</option>
        <option value="数字营销">数字营销</option>
        <option value="金融科技">金融科技</option>
      </select>
    </div>

    <div v-if="courses.length === 0" class="card">
      <EmptyState text="暂无课程" />
    </div>

    <div v-else class="grid grid-cols-3 gap-5">
      <div
        v-for="course in courses"
        :key="course.id"
        class="card overflow-hidden hover:shadow-md transition-shadow duration-200 cursor-pointer"
        @click="router.push(`/courses/${course.id}`)"
      >
        <div class="h-36 flex items-center justify-center" :class="coverGradient(course.id)">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-12 h-12 text-white/60"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        </div>
        <div class="p-4">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-xs px-2 py-0.5 rounded-full bg-primary-50 text-primary-500">{{ course.category }}</span>
          </div>
          <h3 class="text-base font-medium text-surface-600 mb-1 truncate">{{ course.title }}</h3>
          <p class="text-sm text-surface-400 mb-3">{{ course.teacherName || '未知教师' }}</p>
          <div v-if="course.progress !== undefined" class="mb-3">
            <div class="flex justify-between text-xs text-surface-400 mb-1">
              <span>学习进度</span>
              <span>{{ course.progress }}%</span>
            </div>
            <div class="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div class="h-full bg-accent-300 rounded-full" :style="{ width: course.progress + '%' }" />
            </div>
          </div>
          <button class="btn-secondary text-sm w-full" @click.stop="router.push(`/courses/${course.id}`)">
            进入学习
          </button>
        </div>
      </div>
    </div>

    <div v-if="total > pageSize" class="flex justify-center mt-6 gap-2">
      <button
        v-for="p in totalPages"
        :key="p"
        class="w-8 h-8 rounded-lg text-sm"
        :class="p === page ? 'bg-primary-500 text-white' : 'bg-white text-surface-500 border border-gray-200 hover:bg-gray-50'"
        @click="page = p; fetchCourses()"
      >
        {{ p }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { get } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'


const router = useRouter()
const userStore = useUserStore()

const courses = ref<any[]>([])
const keyword = ref('')
const category = ref('')
const page = ref(1)
const pageSize = 9
const total = ref(0)

const totalPages = computed(() => Math.ceil(total.value / pageSize))

const gradients = [
  'bg-gradient-to-br from-primary-500 to-primary-700',
  'bg-gradient-to-br from-accent-300 to-accent-500',
  'bg-gradient-to-br from-primary-400 to-accent-400',
  'bg-gradient-to-br from-primary-600 to-primary-400',
  'bg-gradient-to-br from-accent-400 to-accent-600',
]

function coverGradient(id: number) {
  return gradients[id % gradients.length]
}

let searchTimer: ReturnType<typeof setTimeout>
function handleSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    fetchCourses()
  }, 300)
}

async function fetchCourses() {
  try {
    const params = new URLSearchParams({
      page: String(page.value),
      pageSize: String(pageSize),
    })
    if (keyword.value) params.set('keyword', keyword.value)
    if (category.value) params.set('category', category.value)

    const res = await get<any>(`/courses?${params}`)
    courses.value = res.data?.list || res.data || []
    total.value = res.data?.total || courses.value.length
  } catch {
    courses.value = []
  }
}

onMounted(fetchCourses)
</script>
