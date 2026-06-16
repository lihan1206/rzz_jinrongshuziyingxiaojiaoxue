<template>
  <div>
    <PageHeader :title="isEdit ? '编辑课程' : '创建课程'">
      <template #actions>
        <button class="btn-secondary" @click="router.back()">取消</button>
        <button class="btn-primary" :disabled="saving" @click="handleSubmit">
          {{ saving ? '保存中...' : '保存' }}
        </button>
      </template>
    </PageHeader>

    <div v-if="errorMsg" class="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg">{{ errorMsg }}</div>

    <div class="grid grid-cols-3 gap-6">
      <div class="col-span-2">
        <div class="card p-6 mb-6">
          <h3 class="text-base font-semibold text-surface-600 mb-4">基本信息</h3>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-surface-500 mb-1.5">课程名称</label>
              <input v-model="form.title" class="input-field" placeholder="请输入课程名称" />
            </div>
            <div>
              <label class="block text-sm font-medium text-surface-500 mb-1.5">课程描述</label>
              <textarea v-model="form.description" class="input-field min-h-[100px] resize-y" placeholder="请输入课程描述" />
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-surface-500 mb-1.5">课程分类</label>
                <select v-model="form.category" class="input-field">
                  <option value="">请选择分类</option>
                  <option value="理财基础">理财基础</option>
                  <option value="数字营销">数字营销</option>
                  <option value="金融科技">金融科技</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-surface-500 mb-1.5">封面图</label>
                <input v-model="form.coverImage" class="input-field" placeholder="封面图URL（选填）" />
              </div>
            </div>
          </div>
        </div>

        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-semibold text-surface-600">章节管理</h3>
            <button class="btn-secondary text-sm flex items-center gap-1" @click="addChapter">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
              添加章节
            </button>
          </div>

          <div v-for="(chapter, index) in form.chapters" :key="index" class="border border-gray-100 rounded-lg p-4 mb-4">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm font-medium text-surface-600">第 {{ index + 1 }} 章</span>
              <div class="flex items-center gap-2">
                <button
                  v-if="index > 0"
                  class="text-surface-400 hover:text-primary-500"
                  @click="moveChapter(index, -1)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                </button>
                <button
                  v-if="index < form.chapters.length - 1"
                  class="text-surface-400 hover:text-primary-500"
                  @click="moveChapter(index, 1)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="m19 12-7 7-7-7"/><path d="M12 5v14"/></svg>
                </button>
                <button class="text-surface-400 hover:text-red-500" @click="removeChapter(index)">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                </button>
              </div>
            </div>
            <div class="space-y-3">
              <input v-model="chapter.title" class="input-field" placeholder="章节标题" />
              <div class="grid grid-cols-4 gap-3">
                <select v-model="chapter.contentType" class="input-field">
                  <option value="text">图文</option>
                  <option value="video">视频</option>
                  <option value="document">文档</option>
                </select>
              </div>
              <textarea v-model="chapter.content" class="input-field min-h-[80px] resize-y" placeholder="章节内容" />
            </div>
          </div>

          <div v-if="form.chapters.length === 0" class="text-center py-8 text-surface-400 text-sm">
            暂无章节，点击上方按钮添加
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { get, post, put } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'


const route = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.params.id)
const saving = ref(false)

const form = reactive({
  title: '',
  description: '',
  category: '',
  coverImage: '',
  chapters: [] as { title: string; contentType: string; content: string }[],
})

const errorMsg = ref('')

function addChapter() {
  form.chapters.push({ title: '', contentType: 'text', content: '' })
}

function removeChapter(index: number) {
  form.chapters.splice(index, 1)
}

function moveChapter(index: number, direction: number) {
  const target = index + direction
  const temp = form.chapters[index]
  form.chapters[index] = form.chapters[target]
  form.chapters[target] = temp
}

async function fetchCourse() {
  if (!isEdit.value) return
  try {
    const id = route.params.id
    const res = await get<any>(`/courses/${id}`)
    const data = res.data
    form.title = data.course?.title || data.title || ''
    form.description = data.course?.description || data.description || ''
    form.category = data.course?.category || data.category || ''
    form.coverImage = data.course?.coverImage || data.coverImage || ''
    form.chapters = (data.chapters || []).map((c: any) => ({
      title: c.title,
      contentType: c.contentType || 'text',
      content: c.content || '',
    }))
  } catch {
    // 静默处理
  }
}

async function handleSubmit() {
  errorMsg.value = ''
  if (!form.title.trim()) {
    errorMsg.value = '请输入课程名称'
    return
  }
  if (!form.category) {
    errorMsg.value = '请选择课程分类'
    return
  }
  saving.value = true
  try {
    if (isEdit.value) {
      await put(`/courses/${route.params.id}`, form)
    } else {
      await post('/courses', form)
    }
    router.push('/courses')
  } catch (e: unknown) {
    const err = e as Error
    errorMsg.value = err.message || '保存失败，请重试'
  } finally {
    saving.value = false
  }
}

onMounted(fetchCourse)
</script>
