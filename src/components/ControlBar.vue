<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import PlayIcon from './icons/PlayIcon.vue'
import PauseIcon from './icons/PauseIcon.vue'
import { useSimulationEngine } from '@/composables/useSimulationEngine'
import { computed, onMounted, onUnmounted } from 'vue'

const { currentFrame, isPlaying, fps, totalFrames, progress, toggleSimulation, updateFps } =
  useSimulationEngine()

const fpsArray = computed({
  get: () => [fps.value],
  set: (value: number[]) => {
    if (!isPlaying.value) {
      updateFps(value[0])
    }
  },
})

// Keyboard event handler for spacebar
const handleKeydown = (event: KeyboardEvent) => {
  // Only trigger if spacebar is pressed and no input is focused
  if (
    event.code === 'Space' &&
    !['INPUT', 'TEXTAREA'].includes((event.target as HTMLElement)?.tagName)
  ) {
    event.preventDefault()
    toggleSimulation()
  }
}

// Add and remove event listeners
onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div
    class="sticky bottom-0 z-2000 bg-background/40 backdrop-blur-md border-t border-b border-border"
  >
    <div class="grid grid-cols-3 items-center gap-4 px-4 py-3 lg:px-6">
      <!-- Left section -->
      <div class="flex justify-center">
        <div class="text-sm font-mono">FRAME: {{ currentFrame }}</div>
      </div>

      <!-- Center section -->
      <div class="flex justify-center">
        <Button
          variant="secondary"
          size="sm"
          class="hover:bg-primary"
          :class="{ 'bg-primary': isPlaying }"
          @click="toggleSimulation"
        >
          <div class="rounded size-4 flex items-center justify-center">
            <component :is="isPlaying ? PauseIcon : PlayIcon" />
          </div>
          <span class="text-sm text-muted-foreground">[SPACE]</span>
        </Button>
      </div>
      <!-- Right section -->
      <div class="flex items-center gap-2 justify-center">
        <span
          class="text-sm"
          :class="isPlaying ? 'text-muted-foreground/50' : 'text-muted-foreground'"
          >FPS:</span
        >
        <div class="w-20">
          <Slider
            v-model="fpsArray"
            :max="60"
            :min="1"
            :step="1"
            :class="{ 'opacity-50 pointer-events-none': isPlaying }"
          />
        </div>
        <span
          class="text-sm font-mono w-6 text-right"
          :class="isPlaying ? 'text-muted-foreground/50' : 'text-foreground'"
          >{{ fps }}</span
        >
      </div>
    </div>
  </div>
</template>
