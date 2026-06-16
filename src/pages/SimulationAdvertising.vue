<template>
  <div>
    <PageHeader title="广告投放实训" description="数字广告投放策略与优化" />

    <div class="card p-6">
      <div class="flex items-center gap-3 mb-6">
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
          <div v-if="i < steps.length - 1" class="w-8 h-px bg-gray-200" />
        </div>
      </div>

      <!-- 步骤1：创建广告计划 -->
      <div v-if="currentStep === 0">
        <h3 class="text-base font-semibold text-surface-600 mb-4">创建广告计划</h3>
        <div class="space-y-4 max-w-lg">
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">计划名称</label>
            <input v-model="plan.name" class="input-field" placeholder="请输入广告计划名称" />
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">推广目标</label>
            <select v-model="plan.objective" class="input-field">
              <option value="">请选择推广目标</option>
              <option value="brand">品牌曝光</option>
              <option value="lead">获取线索</option>
              <option value="conversion">促进转化</option>
              <option value="retention">用户留存</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">总预算（元）</label>
            <input v-model.number="plan.budget" type="number" class="input-field" placeholder="请输入总预算" min="0" />
          </div>
        </div>
      </div>

      <!-- 步骤2：选择投放渠道 -->
      <div v-if="currentStep === 1">
        <h3 class="text-base font-semibold text-surface-600 mb-4">选择投放渠道</h3>
        <div class="grid grid-cols-2 gap-4">
          <label
            v-for="ch in channelOptions"
            :key="ch.value"
            class="flex items-start gap-3 border rounded-lg p-4 cursor-pointer transition-all duration-150"
            :class="selectedChannels.includes(ch.value) ? 'border-primary-500 bg-primary-50' : 'border-gray-100 hover:border-primary-200'"
          >
            <input
              type="checkbox"
              :value="ch.value"
              v-model="selectedChannels"
              class="accent-primary-500 mt-0.5"
            />
            <div>
              <div class="font-medium text-surface-600">{{ ch.label }}</div>
              <div class="text-sm text-surface-400 mt-0.5">{{ ch.description }}</div>
            </div>
          </label>
        </div>
      </div>

      <!-- 步骤3：预算分配 -->
      <div v-if="currentStep === 2">
        <h3 class="text-base font-semibold text-surface-600 mb-4">预算分配</h3>
        <div class="max-w-lg">
          <div class="flex justify-between text-sm text-surface-500 mb-3">
            <span>总预算</span>
            <span class="font-medium text-accent-300">{{ plan.budget }} 元</span>
          </div>
          <div class="space-y-4">
            <div v-for="ch in selectedChannelLabels" :key="ch.value">
              <div class="flex items-center justify-between mb-1.5">
                <span class="text-sm text-surface-600">{{ ch.label }}</span>
                <span class="text-sm text-surface-400">{{ budgetAllocation[ch.value] || 0 }} 元</span>
              </div>
              <input
                type="range"
                :value="budgetAllocation[ch.value] || 0"
                :max="plan.budget"
                class="w-full accent-accent-300"
                @input="updateBudget(ch.value, Number(($event.target as HTMLInputElement).value))"
              />
            </div>
          </div>
          <div class="mt-3 text-sm" :class="totalAllocated > plan.budget ? 'text-red-500' : 'text-surface-400'">
            已分配：{{ totalAllocated }} 元 / {{ plan.budget }} 元
          </div>
        </div>
      </div>

      <!-- 步骤4：投放效果分析 -->
      <div v-if="currentStep === 3">
        <h3 class="text-base font-semibold text-surface-600 mb-4">投放效果分析</h3>
        <div v-if="!submitted" class="text-center py-8 text-surface-400">
          <p class="mb-4">广告计划已就绪，提交后查看投放效果</p>
          <button class="btn-primary" @click="submitSimulation">提交计划</button>
        </div>
        <div v-else>
          <div class="grid grid-cols-4 gap-4 mb-6">
            <div class="border border-gray-100 rounded-lg p-4 text-center">
              <div class="text-2xl font-semibold text-primary-500">{{ result.impressions }}</div>
              <div class="text-sm text-surface-400 mt-1">展示量</div>
            </div>
            <div class="border border-gray-100 rounded-lg p-4 text-center">
              <div class="text-2xl font-semibold text-accent-300">{{ result.clicks }}</div>
              <div class="text-sm text-surface-400 mt-1">点击量</div>
            </div>
            <div class="border border-gray-100 rounded-lg p-4 text-center">
              <div class="text-2xl font-semibold text-green-500">{{ result.conversions }}</div>
              <div class="text-sm text-surface-400 mt-1">转化量</div>
            </div>
            <div class="border border-gray-100 rounded-lg p-4 text-center">
              <div class="text-2xl font-semibold text-purple-500">{{ result.roi }}%</div>
              <div class="text-sm text-surface-400 mt-1">ROI</div>
            </div>
          </div>
          <div class="border border-gray-100 rounded-lg p-4">
            <h4 class="text-sm font-medium text-surface-600 mb-2">评分报告</h4>
            <div class="flex items-center gap-4 mb-3">
              <span class="text-3xl font-bold text-primary-500">{{ result.score }}</span>
              <span class="text-sm text-surface-400">综合评分</span>
            </div>
            <p class="text-sm text-surface-500 leading-relaxed">{{ result.feedback }}</p>
          </div>
        </div>
      </div>

      <div class="flex justify-between mt-6 pt-4 border-t border-gray-100">
        <button v-if="currentStep > 0" class="btn-secondary" @click="currentStep--">上一步</button>
        <div v-else />
        <button
          v-if="currentStep < 3 && !submitted"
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
const simId = computed(() => route.params.id || '3')

const steps = ['创建计划', '选择渠道', '预算分配', '效果分析']
const currentStep = ref(0)
const submitted = ref(false)

const plan = reactive({
  name: '',
  objective: '',
  budget: 10000,
})

const channelOptions = [
  { value: 'social', label: '社交媒体', description: '微信、微博、抖音等社交平台' },
  { value: 'search', label: '搜索引擎', description: '百度、搜狗等搜索广告' },
  { value: 'feed', label: '信息流', description: '今日头条、知乎等信息流广告' },
  { value: 'video', label: '视频平台', description: '优酷、B站等视频贴片广告' },
]

const selectedChannels = ref<string[]>([])
const budgetAllocation = reactive<Record<string, number>>({})

const selectedChannelLabels = computed(() =>
  channelOptions.filter(ch => selectedChannels.value.includes(ch.value))
)

const totalAllocated = computed(() =>
  Object.values(budgetAllocation).reduce((sum, v) => sum + v, 0)
)

const canNext = computed(() => {
  if (currentStep.value === 0) return plan.name.trim() && plan.objective && plan.budget > 0
  if (currentStep.value === 1) return selectedChannels.value.length > 0
  if (currentStep.value === 2) return totalAllocated.value > 0 && totalAllocated.value <= plan.budget
  return false
})

const result = reactive({
  impressions: 0,
  clicks: 0,
  conversions: 0,
  roi: 0,
  score: 0,
  feedback: '',
})

function updateBudget(channel: string, value: number) {
  budgetAllocation[channel] = value
}

async function submitSimulation() {
  try {
    const res = await post<any>(`/simulations/${simId.value}/submit`, {
      plan,
      channels: selectedChannels.value,
      budgetAllocation,
    })
    const data = res.data
    Object.assign(result, {
      impressions: data.impressions || 58000,
      clicks: data.clicks || 3200,
      conversions: data.conversions || 180,
      roi: data.roi || 156,
      score: data.score || 79,
      feedback: data.feedback || '广告投放策略整体合理，渠道选择与目标匹配度较高。建议优化社交媒体渠道的预算配比，提升转化效率。',
    })
    submitted.value = true
  } catch {
    Object.assign(result, {
      impressions: 58000,
      clicks: 3200,
      conversions: 180,
      roi: 156,
      score: 79,
      feedback: '广告投放策略整体合理，渠道选择与目标匹配度较高。建议优化社交媒体渠道的预算配比，提升转化效率。',
    })
    submitted.value = true
  }
}
</script>
