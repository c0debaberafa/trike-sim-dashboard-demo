<script setup lang="ts">
defineProps<{
  title?: string
  data: { name: string; color: string; value: any }[]
}>()
</script>

<template>
  <div
    class="inline-block rounded-md border bg-popover text-popover-foreground shadow-md p-3 min-w-[200px]"
  >
    <div v-if="title" class="text-xs text-muted-foreground mb-2">{{ title }}</div>
    <div v-for="(item, i) in data" :key="i" class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <span class="w-2.5 h-2.5 rounded-sm" :style="{ backgroundColor: item.color }" />
        <span class="text-sm">{{ item.name }}</span>
      </div>
      <span class="font-mono text-sm">{{ item.value }}</span>
    </div>
  </div>
</template>
