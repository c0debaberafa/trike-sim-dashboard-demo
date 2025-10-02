<script setup lang="ts">
import { ref } from 'vue'
import { useSimulationStore } from '@/stores/simulation'

const store = useSimulationStore()

// For now: hardcode or fetch from a JSON index
const runs = ref([
  '3-2-100-aeerlupzrxei',
  '6-2-100-brwohsdwmhvl',
  '9-2-100-cldhavxrgxqy',
  '12-2-100-pybufmkgcghp',
  '15-2-200-ichwguobvshp',
])

const selectedRun = ref(runs.value[0])

// Load the first run on mount
console.log('FileDropdown: Loading initial run:', selectedRun.value)
store.loadSummary(selectedRun.value)

function handleChange(e: Event) {
  const runId = (e.target as HTMLSelectElement).value
  console.log('FileDropdown: Changing to runId:', runId)
  selectedRun.value = runId
  store.loadSummary(runId)
}
</script>

<template>
  <select
    v-model="selectedRun"
    @change="handleChange"
    class="ml-auto text-xs md:text-sm bg-background border border-border rounded px-2 py-1 text-foreground"
  >
    <option v-for="run in runs" :key="run" :value="run">
      {{ run }}
    </option>
  </select>
</template>
