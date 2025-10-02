<script setup lang="ts">
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { useEventStore } from '@/stores/events'
import { nextTick, ref, watch } from 'vue'

const eventStore = useEventStore()
const logContainer = ref<HTMLElement>()

const getEventColor = (event: string) => {
  switch (event) {
    case 'APPEAR':
      return 'text-blue-500'
    case 'ENQUEUE':
      return 'text-red-500'
    case 'LOAD':
      return 'text-yellow-500'
    case 'DROP-OFF':
      return 'text-green-500'
    default:
      return 'text-gray-400'
  }
}

// Auto-scroll to bottom when new entries are added
const scrollToBottom = async () => {
  await nextTick()
  if (logContainer.value) {
    logContainer.value.scrollTop = logContainer.value.scrollHeight
  }
}

// Watch for new log entries and auto-scroll
watch(
  () => eventStore.latestEntries.length,
  () => {
    scrollToBottom()
  },
)
</script>

<template>
  <Card class="h-64">
    <CardHeader class="flex items-center"
      ><div class="rounded-xs bg-primary size-2"></div>
      <span class="text-sm">EVENT LOG</span></CardHeader
    >
    <CardContent class="border-border border-t border-b p-3">
      <div ref="logContainer" class="bg-black rounded-md p-3 max-h-[136px] overflow-y-auto">
        <div class="w-full font-mono text-xs space-y-1">
          <div
            v-for="(log, index) in eventStore.latestEntries"
            :key="index"
            class="text-green-400 flex gap-4"
          >
            <span class="text-gray-500">[{{ log.frame }}]</span>
            <span class="text-white">{{ log.entityId }}</span>
            <span :class="getEventColor(log.eventType)">{{ log.eventType }}</span>
            <span v-if="log.data" class="text-gray-400">{{ log.data }}</span>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
