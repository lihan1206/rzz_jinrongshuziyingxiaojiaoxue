<template>
  <div class="card p-5 flex items-center gap-4">
    <div class="w-1 h-12 rounded-full flex-shrink-0" :class="barColor" />
    <div class="flex-1 min-w-0">
      <div class="text-sm text-surface-400 mb-1">{{ title }}</div>
      <div class="text-2xl font-semibold text-surface-600">{{ value }}</div>
    </div>
    <div v-if="trend !== undefined" class="flex items-center gap-1 text-sm" :class="trend >= 0 ? 'text-green-500' : 'text-red-500'">
      <svg v-if="trend >= 0" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
      <svg v-else xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>
      <span>{{ Math.abs(trend) }}%</span>
    </div>
    <div class="w-8 h-8 text-surface-300 flex-shrink-0" v-html="iconSvg" />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  value: string | number
  iconSvg: string
  trend?: number
  barColor?: string
}>()
</script>
