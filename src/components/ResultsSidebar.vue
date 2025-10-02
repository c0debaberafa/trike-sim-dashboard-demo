<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import SidebarItem from './SidebarItem.vue'
import ResultsIcon from './icons/ResultsIcon.vue'
import { useSimulationStore } from '@/stores/simulation'

const store = useSimulationStore()

const resultItems = computed(() => {
  console.log('Store result:', store.results)
  console.log('Store summary:', store.summary)

  if (!store.results) {
    console.log('No results found, returning empty array')
    return []
  }

  return [
    {
      name: 'TOTAL COMPLETED',
      value: store.summary?.total_trips_completed ?? 0,
      colorClass: 'bg-green-500',
    },
    {
      name: 'COMPLETION RATE',
      value: `${store.summary?.completion_rate ?? 0}%`,
      colorClass: 'bg-green-500',
    },
    {
      name: 'AVG. WAIT TIME',
      value: store.summary?.average_wait_time ?? 0,
      colorClass: 'bg-red-500',
    },
    {
      name: 'AVG. TRAVEL TIME',
      value: store.summary?.average_travel_time ?? 0,
      colorClass: 'bg-yellow-500',
    },
    {
      name: 'AVG. EFFICIENCY',
      value: `${store.summary?.efficiency_percentage?.toFixed(2) || '0.00'}%`,
      colorClass:
        (store.summary?.efficiency_percentage ?? 0) < 34
          ? 'bg-red-500'
          : (store.summary?.efficiency_percentage ?? 0) < 64
            ? 'bg-yellow-500'
            : 'bg-green-500',
    },
  ]
})
</script>

<template>
  <Card class="h-full">
    <CardHeader class="flex items-center pl-3 pr-1">
      <div class="rounded bg-primary size-6 p-1 flex items-center justify-center">
        <ResultsIcon />
      </div>
      <CardTitle class="flex items-center gap-2.5 text-sm font-medium uppercase">
        Results
      </CardTitle>
    </CardHeader>

    <CardContent class="p-1.5 overflow-hidden bg-background border-t border-b py-4">
      <!-- Debug info -->
      <div v-if="!store.summary" class="text-xs text-muted-foreground p-2">
        Loading parameters...
      </div>

      <div class="space-y-2">
        <SidebarItem
          v-for="(param, index) in resultItems"
          :key="index"
          :name="param.name"
          :value="param.value"
          :colorClass="param.colorClass"
        />
      </div>
    </CardContent>
  </Card>
</template>
