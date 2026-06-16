<template>
  <div>
    <PageHeader title="系统配置" description="管理系统基本参数" />

    <div class="max-w-2xl">
      <div class="card p-6">
        <div class="space-y-5">
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">系统名称</label>
            <input v-model="form.systemName" class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">每页显示数量</label>
            <select v-model.number="form.pageSize" class="input-field w-40">
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
              <option :value="100">100</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">作业截止提醒（天）</label>
            <input v-model.number="form.remindDays" type="number" class="input-field w-40" min="1" />
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">允许注册</label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.allowRegister" type="checkbox" class="accent-primary-500" />
              <span class="text-sm text-surface-600">允许新用户自行注册</span>
            </label>
          </div>
        </div>

        <div class="flex justify-end mt-6 pt-4 border-t border-gray-100">
          <button class="btn-primary" :disabled="saving" @click="handleSave">
            {{ saving ? '保存中...' : '保存配置' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { get, put } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'

const saving = ref(false)

const form = reactive({
  systemName: '金融数字营销教学实训系统',
  pageSize: 20,
  remindDays: 3,
  allowRegister: true,
})

async function fetchSettings() {
  try {
    const res = await get<any>('/admin/settings')
    if (res.data) {
      Object.assign(form, res.data)
    }
  } catch {
    // 使用默认值
  }
}

async function handleSave() {
  saving.value = true
  try {
    await put('/admin/settings', form)
  } catch {
    // 静默处理
  } finally {
    saving.value = false
  }
}

onMounted(fetchSettings)
</script>
