<template>
  <div>
    <PageHeader title="用户管理" description="管理系统用户账号">
      <template #actions>
        <button class="btn-primary flex items-center gap-2" @click="openCreateDialog">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
          新增用户
        </button>
      </template>
    </PageHeader>

    <div class="flex items-center gap-4 mb-6">
      <div class="relative flex-1 max-w-md">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-300"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input v-model="keyword" class="input-field pl-10" placeholder="搜索用户名或姓名..." @input="handleSearch" />
      </div>
      <select v-model="filterRole" class="input-field w-36" @change="fetchUsers">
        <option value="">全部角色</option>
        <option value="student">学生</option>
        <option value="teacher">教师</option>
        <option value="admin">管理员</option>
      </select>
    </div>

    <div class="card overflow-hidden">
      <table class="w-full">
        <thead>
          <tr class="bg-gray-50 border-b border-gray-100">
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">用户名</th>
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">姓名</th>
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">角色</th>
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">状态</th>
            <th class="text-left text-sm font-medium text-surface-500 px-5 py-3">创建时间</th>
            <th class="text-right text-sm font-medium text-surface-500 px-5 py-3">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(user, index) in users"
            :key="user.id"
            class="border-b border-gray-50 table-row-hover"
            :class="{ 'table-row-even': index % 2 === 1 }"
          >
            <td class="px-5 py-3 text-sm text-surface-600">{{ user.username }}</td>
            <td class="px-5 py-3 text-sm text-surface-600">{{ user.realName }}</td>
            <td class="px-5 py-3">
              <span class="text-xs px-2 py-0.5 rounded-full" :class="roleClass(user.role)">{{ roleText(user.role) }}</span>
            </td>
            <td class="px-5 py-3">
              <span class="text-xs px-2 py-0.5 rounded-full" :class="user.status !== 'disabled' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'">
                {{ user.status !== 'disabled' ? '正常' : '禁用' }}
              </span>
            </td>
            <td class="px-5 py-3 text-sm text-surface-400">{{ formatDate(user.createdAt) }}</td>
            <td class="px-5 py-3 text-right">
              <button class="text-sm text-primary-500 hover:text-primary-600 mr-3" @click="openEditDialog(user)">编辑</button>
              <button
                class="text-sm hover:text-red-500"
                :class="user.status !== 'disabled' ? 'text-surface-400' : 'text-green-500'"
                @click="toggleStatus(user)"
              >
                {{ user.status !== 'disabled' ? '禁用' : '启用' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="users.length === 0" class="py-8">
        <EmptyState text="暂无用户" />
      </div>
    </div>

    <!-- 新增/编辑弹窗 -->
    <div v-if="dialogVisible" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50" @click.self="dialogVisible = false">
      <div class="card p-6 w-full max-w-md">
        <h3 class="text-base font-semibold text-surface-600 mb-4">{{ isEditing ? '编辑用户' : '新增用户' }}</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">用户名</label>
            <input v-model="dialogForm.username" class="input-field" :disabled="isEditing" placeholder="请输入用户名" />
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">姓名</label>
            <input v-model="dialogForm.realName" class="input-field" placeholder="请输入姓名" />
          </div>
          <div>
            <label class="block text-sm font-medium text-surface-500 mb-1.5">角色</label>
            <select v-model="dialogForm.role" class="input-field">
              <option value="student">学生</option>
              <option value="teacher">教师</option>
              <option value="admin">管理员</option>
            </select>
          </div>
          <div v-if="!isEditing">
            <label class="block text-sm font-medium text-surface-500 mb-1.5">密码</label>
            <input v-model="dialogForm.password" type="password" class="input-field" placeholder="请输入密码" />
          </div>
        </div>
        <div class="flex justify-end gap-3 mt-6">
          <button class="btn-secondary" @click="dialogVisible = false">取消</button>
          <button class="btn-primary" @click="handleDialogSubmit">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { get, post, put } from '@/utils/request'
import PageHeader from '@/components/PageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'


const users = ref<any[]>([])
const keyword = ref('')
const filterRole = ref('')
const page = ref(1)
const pageSize = 20

const dialogVisible = ref(false)
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const dialogForm = reactive({
  username: '',
  realName: '',
  role: 'student',
  password: '',
})

function formatDate(date: string) {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN')
}

function roleClass(role: string) {
  const map: Record<string, string> = {
    student: 'bg-blue-50 text-blue-600',
    teacher: 'bg-purple-50 text-purple-600',
    admin: 'bg-accent-50 text-accent-600',
  }
  return map[role] || 'bg-gray-50 text-gray-600'
}

function roleText(role: string) {
  const map: Record<string, string> = { student: '学生', teacher: '教师', admin: '管理员' }
  return map[role] || role
}

let searchTimer: ReturnType<typeof setTimeout>
function handleSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { page.value = 1; fetchUsers() }, 300)
}

async function fetchUsers() {
  try {
    const params = new URLSearchParams({
      page: String(page.value),
      pageSize: String(pageSize),
    })
    if (keyword.value) params.set('keyword', keyword.value)
    if (filterRole.value) params.set('role', filterRole.value)
    const res = await get<any>(`/users?${params}`)
    users.value = res.data?.list || res.data || []
  } catch {
    users.value = []
  }
}

function openCreateDialog() {
  isEditing.value = false
  editingId.value = null
  dialogForm.username = ''
  dialogForm.realName = ''
  dialogForm.role = 'student'
  dialogForm.password = ''
  dialogVisible.value = true
}

function openEditDialog(user: any) {
  isEditing.value = true
  editingId.value = user.id
  dialogForm.username = user.username
  dialogForm.realName = user.realName
  dialogForm.role = user.role
  dialogForm.password = ''
  dialogVisible.value = true
}

async function handleDialogSubmit() {
  try {
    if (isEditing.value && editingId.value) {
      await put(`/users/${editingId.value}`, {
        realName: dialogForm.realName,
        role: dialogForm.role,
      })
    } else {
      await post('/users', dialogForm)
    }
    dialogVisible.value = false
    await fetchUsers()
  } catch {
    // 静默处理
  }
}

async function toggleStatus(user: any) {
  try {
    const newStatus = user.status === 'disabled' ? 'active' : 'disabled'
    await put(`/users/${user.id}`, { status: newStatus })
    await fetchUsers()
  } catch {
    // 静默处理
  }
}

onMounted(fetchUsers)
</script>
