import { defineStore } from 'pinia'

interface LogEntry {
  frame: number
  entityId: string
  eventType: 'APPEAR' | 'ENQUEUE' | 'LOAD' | 'DROP-OFF'
  data?: string
  timestamp: number
}

export const useEventStore = defineStore('events', {
  state: () => ({
    logEntries: [] as LogEntry[],
    maxEntries: 1000, // Prevent memory issues
    currentRunId: null as string | null,
  }),

  getters: {
    filteredEntries: (state) => {
      // Only show the 4 specified event types
      return state.logEntries.filter((entry) =>
        ['APPEAR', 'ENQUEUE', 'LOAD', 'DROP-OFF'].includes(entry.eventType),
      )
    },

    latestEntries: (state) => {
      // Return the last 100 entries for display
      const filtered = state.logEntries.filter((entry) =>
        ['APPEAR', 'ENQUEUE', 'LOAD', 'DROP-OFF'].includes(entry.eventType),
      )
      return filtered.slice(-100)
    },
  },

  actions: {
    addLogEntry(frame: number, entityId: string, eventType: string, data?: string) {
      // Only log the specified event types
      if (!['APPEAR', 'ENQUEUE', 'LOAD', 'DROP-OFF'].includes(eventType)) {
        return
      }

      const entry: LogEntry = {
        frame,
        entityId,
        eventType: eventType as 'APPEAR' | 'ENQUEUE' | 'LOAD' | 'DROP-OFF',
        data,
        timestamp: Date.now(),
      }

      this.logEntries.push(entry)

      // Keep only the last maxEntries entries
      if (this.logEntries.length > this.maxEntries) {
        this.logEntries = this.logEntries.slice(-this.maxEntries)
      }
    },

    logSimulationLoad(runId: string) {
      const entry: LogEntry = {
        frame: 0,
        entityId: 'system',
        eventType: 'APPEAR', // Using APPEAR as a generic log type
        data: `Simulation ${runId} loaded.`,
        timestamp: Date.now(),
      }

      this.logEntries.push(entry)
      this.currentRunId = runId
    },

    clearLog() {
      this.logEntries = []
      this.currentRunId = null
    },

    resetForNewSimulation() {
      this.clearLog()
    },
  },
})
