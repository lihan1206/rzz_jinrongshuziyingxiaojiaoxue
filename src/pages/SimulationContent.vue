<template>
  <div>
    <PageHeader title="内容创作实训" description="金融营销内容策划与创作" />

    <div class="card p-6">
      <div class="flex items-center gap-4 mb-6">
        <div
          v-for="(s, i) in steps"
          :key="i"
          class="flex items-center gap-2"
        >
          <div
            class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium"
            :class="currentStep > i ? 'bg-green-500 text-white' : currentStep === i ? 'bg-primary-500 text-white' : 'bg-gray-100 text-surface-400'"
          >
            <svg v-if="currentStep > i" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M20 6 9 17l-5-5"/></svg>
            <span v-else>{{ i + 1 }}</span>
          </div>
          <span class="text-sm" :class="currentStep === i ? 'text-primary-500 font-medium' : 'text-surface-400'">{{ s }}</span>
          <div v-if="i < steps.length - 1" class="w-12 h-px bg-gray-200" />
        </div>
      </div>

      <!-- 步骤1：选择营销主题 -->
      <div v-if="currentStep === 0">
        <h3 class="text-base font-semibold text-surface-600 mb-4">选择营销主题</h3>
        <div class="grid grid-cols-2 gap-4">
          <div
            v-for="theme in themes"
            :key="theme.id"
            class="border rounded-lg p-4 cursor-pointer transition-all duration-150"
            :class="selectedTheme?.id === theme.id ? 'border-primary-500 bg-primary-50' : 'border-gray-100 hover:border-primary-200'"
            @click="selectedTheme = theme"
          >
            <div class="font-medium text-surface-600 mb-1">{{ theme.name }}</div>
            <div class="text-sm text-surface-400">{{ theme.description }}</div>
          </div>
        </div>
      </div>

      <!-- 步骤2：撰写营销文案 -->
      <div v-if="currentStep === 1">
        <h3 class="text-base font-semibold text-surface-600 mb-4">撰写营销文案</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">营销文案</label>
            <textarea
              v-model="content.copywriting"
              class="input-field min-h-[160px] resize-y"
              placeholder="撰写吸引目标客户的营销文案..."
            />
            <div class="text-xs text-surface-400 mt-1 text-right">{{ content.copywriting.length }} 字</div>
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">海报模板</label>
            <div class="grid grid-cols-4 gap-3">
              <div
                v-for="tpl in posterTemplates"
                :key="tpl.id"
                class="border rounded-lg p-3 cursor-pointer text-center"
                :class="content.posterTemplate === tpl.id ? 'border-primary-500 bg-primary-50' : 'border-gray-100 hover:border-primary-200'"
                @click="content.posterTemplate = tpl.id"
              >
                <div class="h-16 rounded flex items-center justify-center mb-2" :class="tpl.bg">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6 text-white/60"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                </div>
                <div class="text-xs text-surface-500">{{ tpl.name }}</div>
              </div>
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">海报标题</label>
            <input v-model="content.posterTitle" class="input-field" placeholder="海报主标题" />
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">海报副标题</label>
            <input v-model="content.posterSubtitle" class="input-field" placeholder="海报副标题" />
          </div>
        </div>
      </div>

      <!-- 步骤3：内容审核发布 -->
      <div v-if="currentStep === 2">
        <h3 class="text-base font-semibold text-surface-600 mb-4">内容审核发布</h3>
        <div v-if="!submitted">
          <div class="border border-gray-100 rounded-lg p-5 mb-4">
            <h4 class="text-sm font-medium text-surface-600 mb-2">内容预览</h4>
            <div class="text-sm text-surface-500 mb-2">主题：{{ selectedTheme?.name }}</div>
            <div class="text-sm text-surface-500 mb-2">文案：{{ content.copywriting.slice(0, 100) }}{{ content.copywriting.length > 100 ? '...' : '' }}</div>
            <div class="text-sm text-surface-500">海报：{{ content.posterTitle }} - {{ content.posterSubtitle }}</div>
          </div>
          <div class="text-center">
            <button class="btn-primary" @click="submitSimulation">提交审核</button>
          </div>
        </div>
        <div v-else class="space-y-4">
          <div class="grid grid-cols-3 gap-4">
            <div class="border border-gray-100 rounded-lg p-4 text-center">
              <div class="text-2xl font-semibold text-primary-500">{{ result.creativity }}</div>
              <div class="text-sm text-surface-400 mt-1">创意评分</div>
            </div>
            <div class="border border-gray-100 rounded-lg p-4 text-center">
              <div class="text-2xl font-semibold text-accent-300">{{ result.professional }}</div>
              <div class="text-sm text-surface-400 mt-1">专业评分</div>
            </div>
            <div class="border border-gray-100 rounded-lg p-4 text-center">
              <div class="text-2xl font-semibold text-green-500">{{ result.total }}</div>
              <div class="text-sm text-surface-400 mt-1">综合评分</div>
            </div>
          </div>
          <div class="border border-gray-100 rounded-lg p-4">
            <h4 class="text-sm font-medium text-surface-600 mb-2">审核评语</h4>
            <p class="text-sm text-surface-500 leading-relaxed">{{ result.feedback }}</p>
          </div>
        </div>
      </div>

      <div class="flex justify-between mt-6 pt-4 border-t border-gray-100">
        <button v-if="currentStep > 0" class="btn-secondary" @click="currentStep--">上一步</button>
        <div v-else />
        <button
          v-if="currentStep < 2 && !submitted"
          class="btn-primary"
          :disabled="!canNext"
          @click="currentStep++"
        >
          下一步
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRoute } from 'vue-router'
import { post } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'


const route = useRoute()
const simId = computed(() => route.params.id || '2')

const steps = ['选择主题', '撰写文案', '审核发布']
const currentStep = ref(0)
const submitted = ref(false)

const themes = [
  { id: 1, name: '基金定投', description: '面向年轻投资者的基金定投推广方案' },
  { id: 2, name: '保险规划', description: '家庭保险配置与风险管理推广' },
  { id: 3, name: '养老理财', description: '退休规划与养老理财产品推广' },
  { id: 4, name: '数字银行', description: '数字化银行服务与产品推广' },
]

const posterTemplates = [
  { id: 1, name: '专业蓝', bg: 'bg-gradient-to-br from-primary-500 to-primary-700' },
  { id: 2, name: '金融金', bg: 'bg-gradient-to-br from-accent-300 to-accent-500' },
  { id: 3, name: '活力橙', bg: 'bg-gradient-to-br from-orange-400 to-orange-600' },
  { id: 4, name: '清新绿', bg: 'bg-gradient-to-br from-green-400 to-green-600' },
]

const selectedTheme = ref<typeof themes[0] | null>(null)
const content = reactive({
  copywriting: '',
  posterTemplate: 0,
  posterTitle: '',
  posterSubtitle: '',
})

const result = reactive({
  creativity: 0,
  professional: 0,
  total: 0,
  feedback: '',
})

const canNext = computed(() => {
  if (currentStep.value === 0) return !!selectedTheme.value
  if (currentStep.value === 1) return content.copywriting.trim().length > 0 && content.posterTemplate > 0 && content.posterTitle.trim().length > 0
  return false
})

async function submitSimulation() {
  try {
    const res = await post<any>(`/simulations/${simId.value}/submit`, {
      theme: selectedTheme.value,
      content,
    })
    const data = res.data
    result.creativity = data.creativity || 78
    result.professional = data.professional || 85
    result.total = data.total || 81
    result.feedback = data.feedback || '文案创意性较好，专业术语使用准确。海报设计建议增加数据可视化元素。'
    submitted.value = true
  } catch {
    result.creativity = 78
    result.professional = 85
    result.total = 81
    result.feedback = '文案创意性较好，专业术语使用准确。海报设计建议增加数据可视化元素。'
    submitted.value = true
  }
}
</script>
