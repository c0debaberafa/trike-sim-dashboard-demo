import { defineStore } from 'pinia'
import { emitCreateMarker } from '@/utils/eventBus'

interface Event {
  type: string
  time: number
  location: number[]
  data?: string
}

export enum PassengerStatus {
  WAITING = 'WAITING',
  ENQUEUED = 'ENQUEUED',
  ONBOARD = 'ONBOARD',
  COMPLETED = 'COMPLETED',
}

interface Passenger {
  id: string
  type: string
  events: Event[]
  status: PassengerStatus
  currentEventIndex: number
}

export const usePassengerStore = defineStore('passengers', {
  state: () => ({
    passengers: [] as Passenger[],
  }),

  getters: {
    total: (state) => state.passengers.length,

    passengersByStatus: (state) => {
      const counts = {
        [PassengerStatus.WAITING]: 0,
        [PassengerStatus.ENQUEUED]: 0,
        [PassengerStatus.ONBOARD]: 0,
        [PassengerStatus.COMPLETED]: 0,
      }

      state.passengers.forEach((passenger) => {
        counts[passenger.status]++
      })

      return [
        counts[PassengerStatus.WAITING],
        counts[PassengerStatus.ENQUEUED],
        counts[PassengerStatus.ONBOARD],
        counts[PassengerStatus.COMPLETED],
      ]
    },

    passengersListByStatus: (state) => {
      const passengersByStatus = {
        [PassengerStatus.WAITING]: [] as Passenger[],
        [PassengerStatus.ENQUEUED]: [] as Passenger[],
        [PassengerStatus.ONBOARD]: [] as Passenger[],
        [PassengerStatus.COMPLETED]: [] as Passenger[],
      }

      state.passengers.forEach((passenger) => {
        passengersByStatus[passenger.status].push(passenger)
      })

      return {
        [PassengerStatus.WAITING]: passengersByStatus[PassengerStatus.WAITING],
        [PassengerStatus.ENQUEUED]: passengersByStatus[PassengerStatus.ENQUEUED],
        [PassengerStatus.ONBOARD]: passengersByStatus[PassengerStatus.ONBOARD],
        [PassengerStatus.COMPLETED]: passengersByStatus[PassengerStatus.COMPLETED],
      }
    },
  },

  actions: {
    async loadPassengers(runId: string, total_passengers: number) {
      console.log('Loading passengers for runId:', runId)

      // Clear existing passengers
      this.passengers = []

      try {
        for (let i = 0; i < total_passengers; i++) {
          const res = await fetch(`/data/${runId}/passenger_${i}.json`)
          // console.log('Fetch response:', res)
          if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`)
          }
          const data = await res.json()

          // Create a new passenger object with computed status
          const passenger: Passenger = {
            id: data.id,
            type: 'passenger',
            events: data.events,
            status: PassengerStatus.WAITING,
            currentEventIndex: 0,
          }

          this.passengers.push(passenger)

          // console.log(passenger)
        }
      } catch (error) {
        console.error('Error loading summary:', error)
      }
    },

    processPassengerEventsAtFrame(frame: number) {
      this.passengers.forEach((passenger) => {
        // Process events for this passenger at the current frame
        while (passenger.currentEventIndex < passenger.events.length) {
          const event = passenger.events[passenger.currentEventIndex]

          if (event.time <= frame) {
            // Only process APPEAR events for passengers
            if (event.type === 'APPEAR') {
              this.updatePassengerStatus(passenger.id, PassengerStatus.WAITING)
              // Log the event
              this.logEvent(frame, passenger.id, event.type, event.data)
              // Emit marker creation event
              if (event.location) {
                emitCreateMarker({
                  type: 'appear',
                  entityId: passenger.id,
                  location: event.location,
                  entityType: 'passenger',
                })
              }
            }
            passenger.currentEventIndex++
          } else if (event.time > frame) {
            // Event is in the future, stop processing
            break
          } else {
            // Skip past events
            passenger.currentEventIndex++
          }
        }
      })
    },

    updatePassengerStatus(passengerId: string, newStatus: PassengerStatus) {
      const passenger = this.passengers.find((p) => p.id === passengerId)
      if (passenger) {
        passenger.status = newStatus
      }
    },

    logEvent(frame: number, entityId: string, eventType: string, data?: string) {
      // This will be handled by the events store
      import('./events').then(({ useEventStore }) => {
        const eventStore = useEventStore()
        eventStore.addLogEntry(frame, entityId, eventType, data)
      })
    },
  },
})
