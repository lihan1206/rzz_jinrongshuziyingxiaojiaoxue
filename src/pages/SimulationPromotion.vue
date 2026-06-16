<template>
  <div>
    <PageHeader title="理财推广实训" description="理财产品推广全流程实训" />

    <div class="flex gap-6">
      <div class="flex-1">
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

          <!-- 步骤1：选择理财产品 -->
          <div v-if="currentStep === 0">
            <h3 class="text-base font-semibold text-surface-600 mb-4">选择理财产品</h3>
            <div class="grid grid-cols-2 gap-4">
              <div
                v-for="product in products"
                :key="product.id"
                class="border rounded-lg p-4 cursor-pointer transition-all duration-150"
                :class="selectedProduct?.id === product.id ? 'border-primary-500 bg-primary-50' : 'border-gray-100 hover:border-primary-200'"
                @click="selectedProduct = product"
              >
                <div class="flex items-center justify-between mb-2">
                  <span class="font-medium text-surface-600">{{ product.name }}</span>
                  <span class="text-xs px-2 py-0.5 rounded-full" :class="riskClass(product.riskLevel)">{{ product.riskLevel }}</span>
                </div>
                <div class="text-sm text-surface-400">{{ product.type }}</div>
                <div class="text-accent-300 font-semibold mt-2">预期收益 {{ product.expectedReturn }}</div>
              </div>
            </div>
          </div>

          <!-- 步骤2：制定推广方案 -->
          <div v-if="currentStep === 1">
            <h3 class="text-base font-semibold text-surface-600 mb-4">制定推广方案</h3>
            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-surface-500 mb-1.5">目标客户群</label>
                <select v-model="plan.targetGroup" class="input-field">
                  <option value="">请选择目标客户群</option>
                  <option value="young">年轻白领</option>
                  <option value="family">家庭理财</option>
                  <option value="retiree">退休人群</option>
                  <option value="enterprise">企业客户</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-surface-500 mb-1.5">推广渠道</label>
                <div class="grid grid-cols-2 gap-2">
                  <label
                    v-for="ch in channels"
                    :key="ch.value"
                    class="flex items-center gap-2 px-3 py-2 border rounded-lg cursor-pointer"
                    :class="plan.channels.includes(ch.value) ? 'border-primary-500 bg-primary-50' : 'border-gray-100'"
                  >
                    <input
                      type="checkbox"
                      :value="ch.value"
                      v-model="plan.channels"
                      class="accent-primary-500"
                    />
                    <span class="text-sm text-surface-600">{{ ch.label }}</span>
                  </label>
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-surface-500 mb-1.5">推广话术</label>
                <textarea v-model="plan.script" class="input-field min-h-[120px] resize-y" placeholder="撰写推广话术..." />
              </div>
            </div>
          </div>

          <!-- 步骤3：查看推广效果 -->
          <div v-if="currentStep === 2">
            <h3 class="text-base font-semibold text-surface-600 mb-4">推广效果分析</h3>
            <div v-if="!submitted" class="text-center py-8 text-surface-400">
              <p class="mb-4">方案已准备就绪，提交后查看推广效果</p>
              <button class="btn-primary" @click="submitSimulation">提交方案</button>
            </div>
            <div v-else class="space-y-4">
              <div class="grid grid-cols-3 gap-4">
                <div class="border border-gray-100 rounded-lg p-4 text-center">
                  <div class="text-2xl font-semibold text-primary-500">{{ result.reach }}</div>
                  <div class="text-sm text-surface-400 mt-1">触达人数</div>
                </div>
                <div class="border border-gray-100 rounded-lg p-4 text-center">
                  <div class="text-2xl font-semibold text-accent-300">{{ result.conversion }}%</div>
                  <div class="text-sm text-surface-400 mt-1">转化率</div>
                </div>
                <div class="border border-gray-100 rounded-lg p-4 text-center">
                  <div class="text-2xl font-semibold text-green-500">{{ result.score }}</div>
                  <div class="text-sm text-surface-400 mt-1">评分</div>
                </div>
              </div>
              <div class="border border-gray-100 rounded-lg p-4">
                <h4 class="text-sm font-medium text-surface-600 mb-2">客户反馈</h4>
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

      <div class="w-72 flex-shrink-0">
        <div class="card p-5 sticky top-0">
          <h3 class="text-sm font-semibold text-surface-600 mb-4">实时数据</h3>
          <div class="space-y-3">
            <div class="flex justify-between text-sm">
              <span class="text-surface-400">当前步骤</span>
              <span class="text-surface-600">{{ currentStep + 1 }} / 3</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-surface-400">选择产品</span>
              <span :class="selectedProduct ? 'text-green-500' : 'text-surface-400'">{{ selectedProduct ? selectedProduct.name : '未选择' }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-surface-400">推广渠道</span>
              <span class="text-surface-600">{{ plan.channels.length }} 个</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-surface-400">话术字数</span>
              <span class="text-surface-600">{{ plan.script.length }}</span>
            </div>
          </div>
        </div>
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
const simId = computed(() => route.params.id || '1')

const steps = ['选择产品', '制定方案', '查看效果']
const currentStep = ref(0)
const submitted = ref(false)

const products = [
  { id: 1, name: '稳盈宝', type: '货币基金', riskLevel: '低风险', expectedReturn: '3.2%' },
  { id: 2, name: '成长优选', type: '混合基金', riskLevel: '中风险', expectedReturn: '6.8%' },
  { id: 3, name: '科创先锋', type: '股票基金', riskLevel: '高风险', expectedReturn: '12.5%' },
  { id: 4, name: '安心养老', type: '养老理财', riskLevel: '低风险', expectedReturn: '4.1%' },
]

const channels = [
  { label: '社交媒体', value: 'social' },
  { label: '线下活动', value: 'offline' },
  { label: '电话营销', value: 'phone' },
  { label: '线上广告', value: 'ads' },
]

const selectedProduct = ref<typeof products[0] | null>(null)
const plan = reactive({
  targetGroup: '',
  channels: [] as string[],
  script: '',
})

const result = reactive({
  reach: 0,
  conversion: 0,
  score: 0,
  feedback: '',
})

const canNext = computed(() => {
  if (currentStep.value === 0) return !!selectedProduct.value
  if (currentStep.value === 1) return plan.targetGroup && plan.channels.length > 0 && plan.script.trim()
  return false
})

function riskClass(level: string) {
  if (level === '低风险') return 'bg-green-50 text-green-600'
  if (level === '中风险') return 'bg-yellow-50 text-yellow-600'
  return 'bg-red-50 text-red-600'
}

async function submitSimulation() {
  try {
    const res = await post<any>(`/simulations/${simId.value}/submit`, {
      product: selectedProduct.value,
      plan,
    })
    const data = res.data
    result.reach = data.reach || 1250
    result.conversion = data.conversion || 8.5
    result.score = data.score || 82
    result.feedback = data.feedback || '推广方案整体思路清晰，目标客户定位准确，话术具有说服力。建议增加更多数据支撑。'
    submitted.value = true
  } catch {
    result.reach = 1250
    result.conversion = 8.5
    result.score = 82
    result.feedback = '推广方案整体思路清晰，目标客户定位准确，话术具有说服力。建议增加更多数据支撑。'
    submitted.value = true
  }
}
</script>
