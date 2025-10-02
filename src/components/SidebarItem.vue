<script setup lang="ts">
interface ParameterItemProps {
  name: string
  value: string | number
  colorClass: string
}

const props = defineProps<ParameterItemProps>()
</script>

<template>
  <div class="p-3 rounded-lg border bg-black dark border-border shadow-sm">
    <div class="flex items-start gap-3">
      <div :class="`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${props.colorClass}`" />
      <div class="flex-1 min-w-0">
        <p class="text-xs font-medium mb-1 text-muted-foreground">{{ props.name }}</p>
        <p class="text-sm font-bold font-mono">{{ props.value }}</p>
      </div>
    </div>
  </div>
</template>
