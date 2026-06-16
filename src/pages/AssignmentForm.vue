<template>
  <div>
    <PageHeader title="创建作业">
      <template #actions>
        <button class="btn-secondary" @click="router.back()">取消</button>
        <button class="btn-primary" :disabled="saving" @click="handleSubmit">
          {{ saving ? '保存中...' : '发布作业' }}
        </button>
      </template>
    </PageHeader>

    <div class="max-w-2xl">
      <div class="card p-6">
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">作业标题</label>
            <input v-model="form.title" class="input-field" placeholder="请输入作业标题" />
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">作业描述</label>
            <textarea v-model="form.description" class="input-field min-h-[120px] resize-y" placeholder="请输入作业要求和说明" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-surface-500 mb-1.5">所属课程</label>
              <select v-model="form.courseId" class="input-field">
                <option value="">请选择课程</option>
                <option v-for="c in courses" :key="c.id" :value="c.id">{{ c.title }}</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-surface-500 mb-1.5">截止时间</label>
              <input v-model="form.deadline" type="datetime-local" class="input-field" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { get, post } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'

const router = useRouter()
const saving = ref(false)
const courses = ref<any[]>([])

const form = reactive({
  title: '',
  description: '',
  courseId: '',
  deadline: '',
})

async function fetchCourses() {
  try {
    const res = await get<any>('/courses?pageSize=100')
    courses.value = res.data?.list || res.data || []
  } catch {
    courses.value = []
  }
}

async function handleSubmit() {
  if (!form.title.trim() || !form.courseId) return
  saving.value = true
  try {
    await post('/assignments', form)
    router.push('/assignments')
  } catch {
    // 静默处理
  } finally {
    saving.value = false
  }
}

onMounted(fetchCourses)
</script>
