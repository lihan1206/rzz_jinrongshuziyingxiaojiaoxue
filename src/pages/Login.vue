<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-700 via-primary-500 to-primary-600">
    <div class="w-full max-w-md">
      <div class="card p-10">
        <div class="text-center mb-8">
          <h1 class="text-2xl font-bold text-primary-500">金融数字营销</h1>
          <h1 class="text-2xl font-bold text-primary-500">教学实训系统</h1>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-5">
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">用户名</label>
            <div class="relative">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-300"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
              <input
                v-model="form.username"
                type="text"
                placeholder="请输入用户名"
                class="input-field pl-10"
                autocomplete="username"
              />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">密码</label>
            <div class="relative">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-300"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <input
                v-model="form.password"
                type="password"
                placeholder="请输入密码"
                class="input-field pl-10"
                autocomplete="current-password"
              />
            </div>
          </div>

          <div v-if="errorMsg" class="text-red-500 text-sm text-center">{{ errorMsg }}</div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full py-2.5 rounded-lg font-medium text-white bg-primary-500 border-2 border-accent-300 hover:bg-primary-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ loading ? '登录中...' : '登 录' }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'


const router = useRouter()
const userStore = useUserStore()

const form = reactive({ username: '', password: '' })
const loading = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  if (!form.username || !form.password) {
    errorMsg.value = '请输入用户名和密码'
    return
  }

  loading.value = true
  errorMsg.value = ''

  try {
    await userStore.login(form.username, form.password)
    router.push('/dashboard')
  } catch (e: unknown) {
    const err = e as Error
    errorMsg.value = err.message || '登录失败，请检查用户名和密码'
  } finally {
    loading.value = false
  }
}
</script>
