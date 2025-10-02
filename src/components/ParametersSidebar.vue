<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import SidebarItem from './SidebarItem.vue'
import ParametersIcon from './icons/ParametersIcon.vue'
import { useSimulationStore } from '@/stores/simulation'

const store = useSimulationStore()

const parameterItems = computed(() => {
  console.log('Store parameters:', store.parameters)
  console.log('Store summary:', store.summary)

  if (!store.parameters) {
    console.log('No parameters found, returning empty array')
    return []
  }

  return [
    {
      name: 'TOTAL TRIKES',
      value: store.parameters.total_trikes,
      colorClass: 'bg-green-500',
    },
    {
      name: 'ROAM TRIKE CHANCE',
      value: `${store.parameters.roaming_trike_chance * 100}%`,
      colorClass: 'bg-green-500',
    },
    {
      name: 'SCHEDULER',
      value: store.parameters.use_smart_scheduler ? 'SMART' : 'FIFO',
      colorClass: 'bg-yellow-500',
    },
    {
      name: 'TOTAL PASSENGERS',
      value: store.parameters.total_passengers,
      colorClass: 'bg-red-500',
    },
    {
      name: 'ROAD PASSENGER CHANCE',
      value: `${store.parameters.road_passenger_chance * 100}%`,
      colorClass: 'bg-red-500',
    },
  ]
})
</script>

<template>
  <Card class="h-full">
    <CardHeader class="flex items-center pl-3 pr-1">
      <div class="rounded bg-primary size-6 p-1 flex items-center justify-center">
        <ParametersIcon />
      </div>
      <CardTitle class="flex items-center gap-2.5 text-sm font-medium uppercase">
        Parameters
      </CardTitle>
    </CardHeader>

    <CardContent class="p-1.5 overflow-hidden border-t border-b py-4">
      <!-- Debug info -->
      <div v-if="!store.parameters" class="text-xs text-muted-foreground p-2">
        Loading parameters...
      </div>

      <div class="space-y-2">
        <SidebarItem
          v-for="(param, index) in parameterItems"
          :key="index"
          :name="param.name"
          :value="param.value"
          :colorClass="param.colorClass"
        />
      </div>
    </CardContent>
  </Card>
</template>
