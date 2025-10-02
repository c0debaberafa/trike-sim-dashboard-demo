<script setup lang="ts">
import MapView from '@/components/MapView.vue'
import EventLog from '@/components/EventLog.vue'
import PassengerStatus from '@/components/PassengerStatus.vue'
import TrikeStatus from '@/components/TrikeStatus.vue'

defineOptions({ name: 'AppDashboard' })
</script>

<template>
  <div class="space-y-6 px-3 lg:px-6 md:py-10">
    <MapView />
    <EventLog />
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <PassengerStatus />
      <TrikeStatus />
    </div>
  </div>
</template>
