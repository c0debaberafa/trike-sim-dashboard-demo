import { ref, computed, watch } from 'vue'
import { useTrikeStore } from '@/stores/trikes'
import { usePassengerStore } from '@/stores/passengers'
import { useEventStore } from '@/stores/events'
import { useSimulationStore } from '@/stores/simulation'
import { emitUpdateTrikePosition } from '@/utils/eventBus'

export function useSimulationEngine() {
  const currentFrame = ref(0)
  const isPlaying = ref(false)
  const fps = ref(30)

  const trikeStore = useTrikeStore()
  const passengerStore = usePassengerStore()
  const eventStore = useEventStore()
  const simulationStore = useSimulationStore()

  let animationFrameId: number | null = null
  let lastFrameTime = 0
  let frameAccumulator = 0

  // Map processing function (will be set by MapView)
  let processMapEventsAtFrame: ((frame: number) => void) | null = null

  // Update trike positions based on current frame
  const updateTrikePositions = (frame: number) => {
    // console.log(
    //   `Updating trike positions for frame ${frame}. Total trikes: ${trikeStore.trikes.length}`,
    // )
    trikeStore.trikes.forEach((trike) => {
      // Get trike position at current frame (path index = frame)
      if (trike.path && frame < trike.path.length) {
        const positionData = trike.path[frame]
        // Handle both array format [lng, lat] and object format {type: "point", data: [lng, lat]}
        let coordinates: number[] | null = null
        if (Array.isArray(positionData) && positionData.length === 2) {
          coordinates = positionData
        } else if (
          positionData &&
          typeof positionData === 'object' &&
          'data' in positionData &&
          positionData.data &&
          Array.isArray(positionData.data) &&
          positionData.data.length === 2
        ) {
          coordinates = positionData.data
        }

        if (coordinates) {
          // console.log(`Emitting position update for trike ${trike.id} at frame ${frame}`)
          emitUpdateTrikePosition({
            trikeId: trike.id,
            position: coordinates,
          })
        }
      }
    })
  }

  const processFrame = () => {
    // Check if we've reached the end time
    const endTime = simulationStore.endTime
    console.log('Processing frame:', currentFrame.value, 'End time:', endTime)
    if (endTime > 0 && currentFrame.value >= endTime) {
      console.log('Simulation reached end time:', endTime)
      pauseSimulation()
      return
    }

    // 1. Process passenger APPEAR events
    passengerStore.processPassengerEventsAtFrame(currentFrame.value)

    // 2. Process trike events (ENQUEUE, LOAD, DROP-OFF)
    trikeStore.processTrikeEventsAtFrame(currentFrame.value)

    // 3. Update trike positions
    updateTrikePositions(currentFrame.value)

    // 4. Process map events (markers)
    if (processMapEventsAtFrame) {
      processMapEventsAtFrame(currentFrame.value)
    }

    currentFrame.value++
    console.log('Frame processed:', currentFrame.value)
  }

  const animate = (currentTime: number) => {
    if (!isPlaying.value) {
      animationFrameId = null
      return
    }

    // Calculate delta time
    const deltaTime = currentTime - lastFrameTime
    lastFrameTime = currentTime

    // Accumulate time based on target FPS
    frameAccumulator += deltaTime
    const targetFrameTime = 1000 / fps.value // Convert FPS to milliseconds per frame

    // Process frames based on accumulated time
    while (frameAccumulator >= targetFrameTime) {
      processFrame()
      frameAccumulator -= targetFrameTime
    }

    // Schedule next frame
    animationFrameId = requestAnimationFrame(animate)
  }

  const startSimulation = () => {
    console.log('Starting simulation...')
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId)
    }

    isPlaying.value = true
    lastFrameTime = performance.now()
    frameAccumulator = 0

    animationFrameId = requestAnimationFrame(animate)
    console.log('Animation frame scheduled:', animationFrameId)
  }

  const pauseSimulation = () => {
    isPlaying.value = false
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }
  }

  const toggleSimulation = () => {
    if (isPlaying.value) {
      pauseSimulation()
    } else {
      startSimulation()
    }
  }

  const resetSimulation = () => {
    pauseSimulation()
    currentFrame.value = 0

    // Reset event indices for all entities
    trikeStore.trikes.forEach((trike) => {
      trike.currentEventIndex = 0
      trike.currentPassengers.clear()
      trike.status = 'DEFAULT' as any
    })

    passengerStore.passengers.forEach((passenger) => {
      passenger.currentEventIndex = 0
      passenger.status = 'WAITING' as any
    })

    // Clear event log
    eventStore.clearLog()
  }

  const resetForNewSimulation = () => {
    console.log('resetForNewSimulation called - resetting frame from', currentFrame.value, 'to 0')
    // Reset simulation state when loading a new simulation
    pauseSimulation()
    currentFrame.value = 0
    frameAccumulator = 0
    lastFrameTime = 0

    // Reset event indices for all entities
    trikeStore.trikes.forEach((trike) => {
      trike.currentEventIndex = 0
      trike.currentPassengers.clear()
      trike.status = 'DEFAULT' as any
    })

    passengerStore.passengers.forEach((passenger) => {
      passenger.currentEventIndex = 0
      passenger.status = 'WAITING' as any
    })
    console.log('Reset complete - currentFrame is now:', currentFrame.value)
  }

  const updateFps = (newFps: number) => {
    fps.value = newFps

    // Reset frame accumulator when FPS changes to prevent timing issues
    frameAccumulator = 0
    lastFrameTime = performance.now()
  }

  // Computed properties
  const totalFrames = computed(() => {
    // Use endTime from metadata if available, otherwise calculate from events
    const endTime = simulationStore.endTime
    if (endTime > 0) {
      return endTime
    }

    // Fallback: Calculate total frames based on the latest event time across all entities
    let maxFrame = 0

    trikeStore.trikes.forEach((trike) => {
      if (trike.events.length > 0) {
        const lastEvent = trike.events[trike.events.length - 1]
        maxFrame = Math.max(maxFrame, lastEvent.time)
      }
    })

    passengerStore.passengers.forEach((passenger) => {
      if (passenger.events.length > 0) {
        const lastEvent = passenger.events[passenger.events.length - 1]
        maxFrame = Math.max(maxFrame, lastEvent.time)
      }
    })

    return maxFrame
  })

  const progress = computed(() => {
    if (totalFrames.value === 0) return 0
    return (currentFrame.value / totalFrames.value) * 100
  })

  // Watch for simulation changes and reset automatically
  watch(
    () => simulationStore.metadata?.id,
    (newId, oldId) => {
      if (newId && newId !== oldId) {
        console.log('New simulation detected, resetting state...')
        resetForNewSimulation()
      }
    },
  )

  return {
    // State
    currentFrame,
    isPlaying,
    fps,

    // Computed
    totalFrames,
    progress,

    // Actions
    processFrame,
    startSimulation,
    pauseSimulation,
    toggleSimulation,
    resetSimulation,
    resetForNewSimulation,
    updateFps,

    // Map processing registration
    registerMapProcessor: (processor: (frame: number) => void) => {
      processMapEventsAtFrame = processor
    },
  }
}
