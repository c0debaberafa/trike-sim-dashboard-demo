<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { DonutChart } from '@/components/ui/chart-donut'
import MyDonutTooltip from '@/components/MyDonutTooltip.vue'
import { useTrikeStore, TrikeStatus } from '@/stores/trikes'

const trikeStore = useTrikeStore()

// Interface for trike entity with passenger info
interface TrikeEntity {
  id: string
  passengers: string[]
}

// Helper function to convert trike ID to abbreviated format (t0, t1, etc.)
function getAbbreviatedId(trikeId: string): string {
  const match = trikeId.match(/trike_(\d+)/)
  return match ? `t${match[1]}` : trikeId
}

// Helper function to convert passenger ID to abbreviated format (p0, p1, etc.)
function getAbbreviatedPassengerId(passengerId: string): string {
  const match = passengerId.match(/passenger_(\d+)/)
  return match ? `p${match[1]}` : passengerId
}

// Define status colors
const statusColors = {
  [TrikeStatus.ENQUEUED]: 'text-red-500',
  [TrikeStatus.SERVING]: 'text-yellow-500',
  [TrikeStatus.DEFAULT]: 'text-green-500',
}

// Get trikes grouped by status with abbreviated IDs and passenger info
const trikeStatuses = computed(() => {
  const trikesByStatus = trikeStore.trikesListByStatus

  return [
    {
      status: TrikeStatus.ENQUEUED,
      entities: trikesByStatus[TrikeStatus.ENQUEUED].map((t) => ({
        id: getAbbreviatedId(t.id),
        passengers: Array.from(t.currentPassengers).map(getAbbreviatedPassengerId),
      })),
      color: statusColors[TrikeStatus.ENQUEUED],
    },
    {
      status: TrikeStatus.SERVING,
      entities: trikesByStatus[TrikeStatus.SERVING].map((t) => ({
        id: getAbbreviatedId(t.id),
        passengers: Array.from(t.currentPassengers).map(getAbbreviatedPassengerId),
      })),
      color: statusColors[TrikeStatus.SERVING],
    },
    {
      status: TrikeStatus.DEFAULT,
      entities: trikesByStatus[TrikeStatus.DEFAULT].map((t) => ({
        id: getAbbreviatedId(t.id),
        passengers: Array.from(t.currentPassengers).map(getAbbreviatedPassengerId),
      })),
      color: statusColors[TrikeStatus.DEFAULT],
    },
  ]
})

const statusTotals = computed(() => {
  const total = trikeStatuses.value.reduce((sum, s) => s.entities.length + sum, 0)
  return trikeStatuses.value.map((s) => ({
    count: s.entities.length,
    percentage: total > 0 ? (s.entities.length / total) * 100 : 0,
  }))
})

const donutData = computed(() =>
  statusTotals.value.map((s, index) => ({
    name: trikeStatuses.value[index].status,
    count: s.count,
  })),
)
</script>

<template>
  <Card class="">
    <CardHeader class="flex items-center"
      ><div class="rounded-xs bg-primary size-2"></div>
      <span class="text-sm">TRIKE STATUS</span></CardHeader
    >

    <CardContent class="bg-background p-3 py-4 h-full border-b border-t border-border">
      <div class="flex flex-col items-center gap-4 w-full">
        <!-- Donut chart -->
        <DonutChart
          index="name"
          :category="'count'"
          :data="donutData"
          :colors="['red', 'yellow', 'green']"
          :use-overlay-center-label="true"
          center-label-class="font-mono text-xl text-foreground"
          class=""
          :custom-tooltip="MyDonutTooltip"
        />

        <!-- Status list centered as container, left-aligned inside -->
        <div class="w-full text-left space-y-2">
          <div
            v-for="(status, index) in trikeStatuses"
            :key="index"
            class="text-sm bg-black border-border border-1 rounded-md p-2"
          >
            <div class="flex items-center gap-2 mb-1">
              <span :class="status.color">{{ status.status }}</span>
              <span class="text-gray-400">({{ status.entities.length }})</span>
            </div>
            <div class="text-white font-mono text-xs">
              {{
                status.entities
                  .map((entity) =>
                    entity.passengers.length > 0
                      ? `${entity.id} [${entity.passengers.join(', ')}]`
                      : entity.id,
                  )
                  .join(', ')
              }}
            </div>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
