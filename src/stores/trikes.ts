import { defineStore } from 'pinia'
import {
  emitCreateMarker,
  emitRemoveMarker,
  emitUpdateTrikeStatus,
  emitEnqueueLineCreate,
  emitEnqueueLineRemove,
} from '@/utils/eventBus'

interface Event {
  type: string
  time: number
  location: number[]
  data?: string
}

export enum TrikeStatus {
  ENQUEUED = 'ENQUEUED',
  SERVING = 'SERVING',
  DEFAULT = 'DEFAULT',
}

interface Trike {
  id: string
  type: string
  events: Event[]
  path: number[][]
  status: TrikeStatus
  currentEventIndex: number
  currentPassengers: Set<string>
}

export const useTrikeStore = defineStore('trikes', {
  state: () => ({
    trikes: [] as Trike[],
  }),

  getters: {
    total: (state) => state.trikes.length,

    trikesByStatus: (state) => {
      const counts = {
        [TrikeStatus.ENQUEUED]: 0,
        [TrikeStatus.SERVING]: 0,
        [TrikeStatus.DEFAULT]: 0,
      }

      state.trikes.forEach((trike) => {
        counts[trike.status]++
      })

      return [
        counts[TrikeStatus.ENQUEUED],
        counts[TrikeStatus.SERVING],
        counts[TrikeStatus.DEFAULT],
      ]
    },

    trikesListByStatus: (state) => {
      const trikesByStatus = {
        [TrikeStatus.ENQUEUED]: [] as Trike[],
        [TrikeStatus.SERVING]: [] as Trike[],
        [TrikeStatus.DEFAULT]: [] as Trike[],
      }

      state.trikes.forEach((trike) => {
        trikesByStatus[trike.status].push(trike)
      })

      return {
        [TrikeStatus.ENQUEUED]: trikesByStatus[TrikeStatus.ENQUEUED],
        [TrikeStatus.SERVING]: trikesByStatus[TrikeStatus.SERVING],
        [TrikeStatus.DEFAULT]: trikesByStatus[TrikeStatus.DEFAULT],
      }
    },
  },

  actions: {
    async loadTrikes(runId: string, total_trikes: number) {
      console.log('Loading trikes for runId:', runId, 'total_trikes:', total_trikes)

      // Clear existing trikes
      this.trikes = []

      try {
        console.log(`Starting to load ${total_trikes} trikes...`)
        for (let i = 0; i < total_trikes; i++) {
          console.log(`Loading trike ${i}...`)
          const res = await fetch(`/data/${runId}/trike_${i}.json`)
          // console.log('Fetch response:', res)
          if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`)
          }
          const data = await res.json()

          // Create a new trike object with computed status
          const trike: Trike = {
            id: data.id,
            type: 'trike',
            events: data.events,
            path: data.path || [],
            status: TrikeStatus.DEFAULT,
            currentEventIndex: 0,
            currentPassengers: new Set(),
          }

          this.trikes.push(trike)
          console.log(`Trike ${trike.id} added to store. Total trikes: ${this.trikes.length}`)

          // Create trike marker at initial position (frame 0)
          if (data.path && data.path.length > 0) {
            const initialPosition = data.path[0]
            // Handle both array format [lng, lat] and object format {type: "point", data: [lng, lat]}
            let coordinates: number[] | null = null
            if (Array.isArray(initialPosition) && initialPosition.length === 2) {
              coordinates = initialPosition
            } else if (
              initialPosition &&
              typeof initialPosition === 'object' &&
              'data' in initialPosition &&
              initialPosition.data &&
              Array.isArray(initialPosition.data) &&
              initialPosition.data.length === 2
            ) {
              coordinates = initialPosition.data
            } else {
              console.log(`Invalid position format for trike ${trike.id}:`, initialPosition)
            }

            if (coordinates) {
              console.log(`Creating trike marker for ${trike.id} at position:`, coordinates)
              console.log(`Emitting CREATE_MARKER event for trike ${trike.id}`)
              emitCreateMarker({
                type: 'appear',
                entityId: trike.id,
                location: coordinates,
                entityType: 'trike',
              })
              // Log trike APPEAR event
              this.logEvent(0, trike.id, 'APPEAR', undefined)
            }
          } else {
            console.log(`No path data for trike ${trike.id}`)
          }

          // console.log(trike)
        }
      } catch (error) {
        console.error('Error loading summary:', error)
      }
    },

    processTrikeEventsAtFrame(frame: number) {
      this.trikes.forEach((trike) => {
        // Process events for this trike at the current frame
        while (trike.currentEventIndex < trike.events.length) {
          const event = trike.events[trike.currentEventIndex]

          if (event.time <= frame) {
            // Process the event based on type
            switch (event.type) {
              case 'ENQUEUE':
                this.updateTrikeStatus(trike.id, TrikeStatus.ENQUEUED)
                // Update passenger status to ENQUEUED
                if (event.data) {
                  this.updatePassengerStatus(event.data, 'ENQUEUED')
                  // Create enqueue line (assumes trike + appear markers exist)
                  console.log('[Trikes] ENQUEUE: emitting ENQUEUE_LINE_CREATE', {
                    trikeId: trike.id,
                    passengerId: event.data,
                    frame,
                  })
                  emitEnqueueLineCreate({ trikeId: trike.id, passengerId: event.data })
                }
                break
              case 'LOAD':
                if (event.data) {
                  trike.currentPassengers.add(event.data)
                  this.updateTrikeStatus(trike.id, TrikeStatus.SERVING)
                  // Update passenger status to ONBOARD
                  this.updatePassengerStatus(event.data, 'ONBOARD')
                  // Remove enqueue line for this passenger (if exists)
                  console.log('[Trikes] LOAD: emitting ENQUEUE_LINE_REMOVE', {
                    passengerId: event.data,
                    trikeId: trike.id,
                    frame,
                  })
                  emitEnqueueLineRemove({ passengerId: event.data })
                  // Emit marker events
                  if (event.location) {
                    emitCreateMarker({
                      type: 'load',
                      entityId: event.data,
                      location: event.location,
                      entityType: 'passenger',
                    })
                    emitRemoveMarker({
                      type: 'appear',
                      entityId: event.data,
                    })
                  }
                }
                break
              case 'DROP-OFF':
                if (event.data) {
                  trike.currentPassengers.delete(event.data)
                  // Update status based on remaining passengers
                  this.updateTrikeStatus(
                    trike.id,
                    trike.currentPassengers.size > 0 ? TrikeStatus.SERVING : TrikeStatus.DEFAULT,
                  )
                  // Update passenger status to COMPLETED
                  this.updatePassengerStatus(event.data, 'COMPLETED')
                  // Emit marker events
                  if (event.location) {
                    emitCreateMarker({
                      type: 'dropoff',
                      entityId: event.data,
                      location: event.location,
                      entityType: 'passenger',
                    })
                    emitRemoveMarker({
                      type: 'load',
                      entityId: event.data,
                    })
                  }
                }
                break
            }

            // Log the event
            this.logEvent(frame, trike.id, event.type, event.data)
            trike.currentEventIndex++
          } else if (event.time > frame) {
            // Event is in the future, stop processing
            break
          } else {
            // Skip past events
            trike.currentEventIndex++
          }
        }
      })
    },

    updateTrikeStatus(trikeId: string, newStatus: TrikeStatus) {
      const trike = this.trikes.find((t) => t.id === trikeId)
      if (trike) {
        trike.status = newStatus
        // Emit status update event for marker color change
        emitUpdateTrikeStatus({
          trikeId: trike.id,
          status: newStatus,
        })
      }
    },

    updatePassengerStatus(passengerId: string, newStatus: string) {
      // Import and use passenger store to update status
      import('./passengers').then(({ usePassengerStore }) => {
        const passengerStore = usePassengerStore()
        passengerStore.updatePassengerStatus(passengerId, newStatus as any)
      })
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
