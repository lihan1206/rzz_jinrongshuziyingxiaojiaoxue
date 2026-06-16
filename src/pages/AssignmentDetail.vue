<template>
  <div>
    <PageHeader :title="assignment?.title || '作业详情'">
      <template #actions>
        <button class="btn-secondary" @click="router.push('/assignments')">返回列表</button>
      </template>
    </PageHeader>

    <div v-if="!assignment" class="card">
      <EmptyState text="作业不存在或已删除" />
    </div>

    <template v-else>
      <!-- 学生视图 -->
      <div v-if="userStore.userRole === 'student'" class="grid grid-cols-3 gap-6">
        <div class="col-span-2">
          <div class="card p-6 mb-6">
            <h3 class="text-base font-semibold text-surface-600 mb-2">作业要求</h3>
            <p class="text-sm text-surface-500 leading-relaxed whitespace-pre-wrap">{{ assignment.description }}</p>
            <div class="flex items-center gap-4 mt-4 text-sm text-surface-400">
              <span>所属课程：{{ assignment.courseName || '-' }}</span>
              <span>截止时间：{{ formatDate(assignment.deadline) }}</span>
            </div>
          </div>

          <div v-if="submission && submission.status === 'graded'" class="card p-6 mb-6 border-l-4 border-green-500">
            <h3 class="text-base font-semibold text-surface-600 mb-3">批改结果</h3>
            <div class="flex items-center gap-4 mb-3">
              <span class="text-3xl font-bold text-primary-500">{{ submission.score }}</span>
              <span class="text-sm text-surface-400">分</span>
            </div>
            <p class="text-sm text-surface-500">{{ submission.feedback || '无评语' }}</p>
          </div>

          <div class="card p-6">
            <h3 class="text-base font-semibold text-surface-600 mb-3">
              {{ submission ? '已提交内容' : '提交作业' }}
            </h3>
            <div v-if="errorMsg" class="mb-3 p-3 bg-red-50 text-red-600 text-sm rounded-lg">{{ errorMsg }}</div>
            <div v-if="submitSuccess" class="mb-3 p-3 bg-green-50 text-green-600 text-sm rounded-lg">提交成功！</div>
            <textarea
              v-model="content"
              class="input-field min-h-[200px] resize-y"
              :disabled="!!submission"
              placeholder="请输入作业内容..."
            />
            <div v-if="!submission" class="flex justify-end mt-4">
              <button class="btn-primary" :disabled="!content.trim()" @click="submitAssignment">提交作业</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 教师视图 -->
      <div v-if="userStore.userRole === 'teacher'" class="grid grid-cols-3 gap-6">
        <div class="col-span-2">
          <div class="card p-6 mb-6">
            <h3 class="text-base font-semibold text-surface-600 mb-2">作业信息</h3>
            <p class="text-sm text-surface-500 leading-relaxed whitespace-pre-wrap mb-3">{{ assignment.description }}</p>
            <div class="flex items-center gap-4 text-sm text-surface-400">
              <span>所属课程：{{ assignment.courseName || '-' }}</span>
              <span>截止时间：{{ formatDate(assignment.deadline) }}</span>
            </div>
          </div>

          <div class="card p-6">
            <h3 class="text-base font-semibold text-surface-600 mb-4">学生提交列表</h3>
            <div v-if="submissions.length === 0" class="text-sm text-surface-400 py-4 text-center">暂无学生提交</div>
            <div
              v-for="sub in submissions"
              :key="sub.studentId"
              class="border border-gray-100 rounded-lg p-4 mb-3 last:mb-0"
            >
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm font-medium text-surface-600">{{ sub.studentName }}</span>
                <span class="text-xs px-2 py-0.5 rounded-full" :class="sub.score !== undefined ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'">
                  {{ sub.score !== undefined ? '已批改' : '待批改' }}
                </span>
              </div>
              <p class="text-sm text-surface-500 mb-3 whitespace-pre-wrap">{{ sub.content }}</p>
              <div v-if="gradingStudentId === sub.studentId" class="border-t border-gray-100 pt-3 space-y-3">
                <div>
                  <label class="block text-sm font-medium text-surface-500 mb-1">评分</label>
                  <input v-model.number="gradeForm.score" type="number" class="input-field w-32" min="0" max="100" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-surface-500 mb-1">评语</label>
                  <textarea v-model="gradeForm.feedback" class="input-field min-h-[60px] resize-y" placeholder="输入评语..." />
                </div>
                <div class="flex justify-end gap-2">
                  <button class="btn-secondary text-sm" @click="gradingStudentId = null">取消</button>
                  <button class="btn-primary text-sm" @click="submitGrade(sub.studentId)">确认批改</button>
                </div>
              </div>
              <button
                v-if="gradingStudentId !== sub.studentId"
                class="text-sm text-primary-500 hover:text-primary-600"
                @click="startGrading(sub)"
              >
                批改
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { get, post } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const assignmentId = Number(route.params.id)
const assignment = ref<any>(null)
const submission = ref<any>(null)
const submissions = ref<any[]>([])
const content = ref('')
const gradingStudentId = ref<number | null>(null)
const gradeForm = reactive({ score: 0, feedback: '' })
const errorMsg = ref('')
const submitSuccess = ref(false)

function formatDate(date: string) {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN')
}

async function fetchAssignment() {
  try {
    const res = await get<any>(`/assignments/${assignmentId}`)
    assignment.value = res.data
    if (userStore.userRole === 'student') {
      submission.value = res.data?.submission || null
      if (submission.value) {
        content.value = submission.value.content || ''
      }
    } else {
      submissions.value = res.data?.submissions || []
    }
  } catch {
    assignment.value = null
  }
}

async function submitAssignment() {
  errorMsg.value = ''
  submitSuccess.value = false
  if (!content.value.trim()) {
    errorMsg.value = '请输入作业内容'
    return
  }
  try {
    await post(`/assignments/${assignmentId}/submit`, { content: content.value })
    submitSuccess.value = true
    await fetchAssignment()
  } catch (e: unknown) {
    const err = e as Error
    errorMsg.value = err.message || '提交失败，请重试'
  }
}

function startGrading(sub: any) {
  gradingStudentId.value = sub.studentId
  gradeForm.score = sub.score || 0
  gradeForm.feedback = sub.feedback || ''
}

async function submitGrade(studentId: number) {
  try {
    await post(`/assignments/${assignmentId}/grade`, {
      studentId,
      score: gradeForm.score,
      feedback: gradeForm.feedback,
    })
    gradingStudentId.value = null
    await fetchAssignment()
  } catch {
    // 静默处理
  }
}

onMounted(fetchAssignment)
</script>
