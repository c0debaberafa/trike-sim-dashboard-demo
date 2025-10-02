<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { DonutChart } from '@/components/ui/chart-donut'
import MyDonutTooltip from '@/components/MyDonutTooltip.vue'
import { usePassengerStore, PassengerStatus } from '@/stores/passengers'

const passengerStore = usePassengerStore()

// Helper function to convert passenger ID to abbreviated format (p0, p1, etc.)
function getAbbreviatedId(passengerId: string): string {
  const match = passengerId.match(/passenger_(\d+)/)
  return match ? `p${match[1]}` : passengerId
}

// Define status colors
const statusColors = {
  [PassengerStatus.WAITING]: 'text-red-500',
  [PassengerStatus.ENQUEUED]: 'text-orange-400',
  [PassengerStatus.ONBOARD]: 'text-yellow-400',
  [PassengerStatus.COMPLETED]: 'text-green-400',
}

// Get passengers grouped by status with abbreviated IDs
const passengerStatuses = computed(() => {
  const passengersByStatus = passengerStore.passengersListByStatus

  return [
    {
      status: PassengerStatus.WAITING,
      entities: passengersByStatus[PassengerStatus.WAITING].map((p) => getAbbreviatedId(p.id)),
      color: statusColors[PassengerStatus.WAITING],
    },
    {
      status: PassengerStatus.ENQUEUED,
      entities: passengersByStatus[PassengerStatus.ENQUEUED].map((p) => getAbbreviatedId(p.id)),
      color: statusColors[PassengerStatus.ENQUEUED],
    },
    {
      status: PassengerStatus.ONBOARD,
      entities: passengersByStatus[PassengerStatus.ONBOARD].map((p) => getAbbreviatedId(p.id)),
      color: statusColors[PassengerStatus.ONBOARD],
    },
    {
      status: PassengerStatus.COMPLETED,
      entities: passengersByStatus[PassengerStatus.COMPLETED].map((p) => getAbbreviatedId(p.id)),
      color: statusColors[PassengerStatus.COMPLETED],
    },
  ]
})

const statusTotals = computed(() => {
  const total = passengerStatuses.value.reduce((sum, s) => s.entities.length + sum, 0)
  return passengerStatuses.value.map((s) => ({
    count: s.entities.length,
    percentage: total > 0 ? (s.entities.length / total) * 100 : 0,
  }))
})

const donutData = computed(() =>
  statusTotals.value.map((s, index) => ({
    name: passengerStatuses.value[index].status,
    count: s.count,
  })),
)
</script>

<template>
  <Card class="">
    <CardHeader class="flex items-center"
      ><div class="rounded-xs bg-primary size-2"></div>
      <span class="text-sm">PASSENGER STATUS</span></CardHeader
    >

    <CardContent class="bg-background p-3 py-4 h-full border-b border-t border-border">
      <div class="flex flex-col items-center gap-4 w-full">
        <!-- Donut chart -->
        <DonutChart
          index="name"
          :category="'count'"
          :data="donutData"
          :colors="['red', 'orange', 'yellow', 'green']"
          :use-overlay-center-label="true"
          center-label-class="font-mono text-xl text-foreground"
          class=""
          :custom-tooltip="MyDonutTooltip"
        />

        <!-- Status list centered as container, left-aligned inside -->
        <div class="w-full text-left space-y-2">
          <div
            v-for="(status, index) in passengerStatuses"
            :key="index"
            class="text-sm bg-black border-border border-1 rounded-md p-2"
          >
            <div class="flex items-center gap-2 mb-1">
              <span :class="status.color">{{ status.status }}</span>
              <span class="text-gray-400">({{ status.entities.length }})</span>
            </div>
            <div class="text-white font-mono text-xs">
              {{ status.entities.join(', ') }}
            </div>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
