<template>
  <div class="flex flex-col items-center justify-center py-16 text-surface-400">
    <div class="w-12 h-12 mb-4" v-html="inboxSvg" />
    <p class="text-base">{{ text }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  text?: string
  iconSvg?: string
}>(), {
  text: '暂无数据',
})

const inboxSvg = computed(() => props.iconSvg || '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>')
</script>
