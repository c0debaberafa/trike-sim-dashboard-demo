import { defineStore } from 'pinia'
import { usePassengerStore } from '@/stores/passengers'
import { useTrikeStore } from './trikes'
import { useEventStore } from './events'
import { emitClearAllMarkers } from '@/utils/eventBus'

interface Parameters {
  total_trikes: number
  total_passengers: number
  use_smart_scheduler: boolean
  roaming_trike_chance: number
  road_passenger_chance: number
}

interface Summary {
  total_trips_completed: number
  completion_rate: number
  average_wait_time: number
  average_travel_time: number
  efficiency_percentage: number
  simulation_parameters: Parameters
}

interface Metadata {
  id: string
  maxTime: number
  endTime: number[]
  lastActivityTime: number
}

export const useSimulationStore = defineStore('simulation', {
  state: () => ({
    summary: null as Summary | null,
    metadata: null as Metadata | null,
  }),

  getters: {
    parameters: (state) => state.summary?.simulation_parameters,
    results: (state) => state.summary,
    endTime: (state) => state.metadata?.endTime?.[0] || state.metadata?.lastActivityTime || 0,
  },

  actions: {
    async loadSummary(runId: string) {
      console.log('Loading summary for runId:', runId)
      try {
        const res = await fetch(`/data/${runId}/summary.json`)
        // console.log('Fetch response:', res)
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`)
        }
        const data = await res.json()
        // console.log('Loaded summary data:', data)
        this.summary = data
        // console.log('Store summary after loading:', this.summary)
        const passengerStore = usePassengerStore()
        const trikeStore = useTrikeStore()
        const eventStore = useEventStore()

        // Load metadata
        const metadataRes = await fetch(`/data/${runId}/metadata.json`)
        if (metadataRes.ok) {
          const metadataData = await metadataRes.json()
          this.metadata = metadataData
          // console.log('Loaded metadata:', metadataData)
        }

        // Clear all markers before loading new simulation
        console.log('Clearing all markers before loading new simulation')
        emitClearAllMarkers()

        await passengerStore.loadPassengers(runId, data.simulation_parameters.total_passengers)
        await trikeStore.loadTrikes(runId, data.simulation_parameters.total_trikes)

        // Process all passenger APPEAR events at frame 0 to create markers and log events
        passengerStore.processPassengerEventsAtFrame(0)

        // Reset simulation state for new simulation
        this.resetSimulationState()

        // Log simulation load
        eventStore.logSimulationLoad(runId)
      } catch (error) {
        console.error('Error loading summary:', error)
      }
    },

    resetSimulationState() {
      // This will be handled by the simulation engine directly
      // We need to trigger the reset from the engine itself
      console.log('resetSimulationState called - should reset frame to 0')
    },
  },
})
