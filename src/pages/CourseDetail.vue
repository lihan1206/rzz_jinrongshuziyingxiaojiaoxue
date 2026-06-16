<template>
  <div>
    <PageHeader :title="course?.title || '课程详情'" :description="course?.description || ''">
      <template #actions>
        <button
          v-if="userStore.userRole === 'teacher' || userStore.userRole === 'admin'"
          class="btn-secondary flex items-center gap-2"
          @click="router.push(`/courses/${courseId}/edit`)"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          编辑课程
        </button>
        <button class="btn-secondary" @click="router.push('/courses')">返回列表</button>
      </template>
    </PageHeader>

    <div v-if="!course" class="card">
      <EmptyState text="课程不存在或已删除" />
    </div>

    <div v-else class="flex gap-6">
      <div class="w-64 flex-shrink-0">
        <div class="card p-4">
          <h3 class="text-sm font-semibold text-surface-600 mb-3">章节目录</h3>
          <div
            v-for="(chapter, index) in chapters"
            :key="chapter.id"
            class="flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer text-sm transition-colors duration-150"
            :class="activeChapterId === chapter.id ? 'bg-primary-50 text-primary-500 font-medium' : 'text-surface-500 hover:bg-gray-50'"
            @click="switchChapter(chapter)"
          >
            <span class="w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0"
              :class="activeChapterId === chapter.id ? 'bg-primary-500 text-white' : 'bg-gray-100 text-surface-400'">
              {{ index + 1 }}
            </span>
            <span class="truncate">{{ chapter.title }}</span>
          </div>
          <div v-if="chapters.length === 0" class="text-sm text-surface-400 py-4 text-center">暂无章节</div>
        </div>
      </div>

      <div class="flex-1 min-w-0">
        <div class="card p-6 mb-4">
          <div v-if="activeChapter">
            <h2 class="text-lg font-semibold text-surface-600 mb-4">{{ activeChapter.title }}</h2>

            <div v-if="activeChapter.contentType === 'video'" class="mb-4">
              <div class="w-full aspect-video bg-gray-900 rounded-lg flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-16 h-16 text-white/40"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>
              </div>
            </div>

            <div v-if="activeChapter.contentType === 'document'" class="prose max-w-none text-surface-500 leading-relaxed whitespace-pre-wrap">
              {{ activeChapter.content }}
            </div>

            <div v-if="activeChapter.contentType === 'text'" class="prose max-w-none text-surface-500 leading-relaxed whitespace-pre-wrap">
              {{ activeChapter.content }}
            </div>
          </div>
          <div v-else class="text-surface-400 text-center py-8">请选择章节开始学习</div>
        </div>

        <div class="card p-5">
          <div class="flex items-center justify-between mb-3">
            <span class="text-sm text-surface-500">学习进度</span>
            <span class="text-sm text-accent-300 font-medium">{{ progress }}%</span>
          </div>
          <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-4">
            <div class="h-full bg-accent-300 rounded-full transition-all duration-500" :style="{ width: progress + '%' }" />
          </div>

          <div class="border-t border-gray-100 pt-4">
            <h4 class="text-sm font-medium text-surface-600 mb-2">学习笔记</h4>
            <textarea
              v-model="noteContent"
              class="input-field min-h-[80px] resize-y"
              placeholder="记录学习心得..."
            />
            <div class="flex justify-end mt-2">
              <button class="btn-primary text-sm" @click="saveNote">保存笔记</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { get, post } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'


const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const courseId = Number(route.params.id)
const course = ref<any>(null)
const chapters = ref<any[]>([])
const activeChapter = ref<any>(null)
const activeChapterId = ref<number | null>(null)
const progress = ref(0)
const noteContent = ref('')

function switchChapter(chapter: any) {
  activeChapter.value = chapter
  activeChapterId.value = chapter.id
  fetchNote(chapter.id)
}

async function fetchCourse() {
  try {
    const res = await get<any>(`/courses/${courseId}`)
    course.value = res.data?.course || res.data
    chapters.value = res.data?.chapters || []
    if (chapters.value.length > 0) {
      switchChapter(chapters.value[0])
    }
  } catch {
    course.value = null
  }
}

async function fetchProgress() {
  try {
    const res = await get<any>(`/courses/${courseId}/progress`)
    progress.value = res.data?.progress || 0
  } catch {
    progress.value = 0
  }
}

async function fetchNote(chapterId: number) {
  try {
    const res = await get<any>(`/notes?chapterId=${chapterId}`)
    const notes = res.data
    noteContent.value = Array.isArray(notes) && notes.length > 0 ? notes[0].content : ''
  } catch {
    noteContent.value = ''
  }
}

async function saveNote() {
  if (!activeChapterId.value || !noteContent.value.trim()) return
  try {
    await post('/notes', { chapterId: activeChapterId.value, content: noteContent.value })
  } catch {
    // 静默处理
  }
}

onMounted(() => {
  fetchCourse()
  fetchProgress()
})
</script>
