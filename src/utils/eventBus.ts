/**
 * Event Bus for communication between stores and components
 * Used for marker creation/removal events
 */

export const eventBus = new EventTarget()

// Event types
export const MARKER_EVENTS = {
  CREATE: 'create-marker',
  REMOVE: 'remove-marker',
  CLEAR_ALL: 'clear-all-markers',
  UPDATE_TRIKE_POSITION: 'update-trike-position',
  UPDATE_TRIKE_STATUS: 'update-trike-status',
  ENQUEUE_LINE_CREATE: 'enqueue-line-create',
  ENQUEUE_LINE_REMOVE: 'enqueue-line-remove',
} as const

// Event data interfaces
export interface CreateMarkerEvent {
  type: 'appear' | 'load' | 'dropoff'
  entityId: string
  location: number[]
  entityType: 'passenger' | 'trike'
}

export interface UpdateTrikePositionEvent {
  trikeId: string
  position: number[]
}

export interface UpdateTrikeStatusEvent {
  trikeId: string
  status: 'DEFAULT' | 'ENQUEUED' | 'SERVING'
}

export interface RemoveMarkerEvent {
  type: 'appear' | 'load' | 'dropoff'
  entityId: string
}

export interface EnqueueLineCreateEvent {
  trikeId: string
  passengerId: string
}

export interface EnqueueLineRemoveEvent {
  passengerId: string
}

// Helper functions for emitting events
export const emitCreateMarker = (data: CreateMarkerEvent) => {
  eventBus.dispatchEvent(new CustomEvent(MARKER_EVENTS.CREATE, { detail: data }))
}

export const emitRemoveMarker = (data: RemoveMarkerEvent) => {
  eventBus.dispatchEvent(new CustomEvent(MARKER_EVENTS.REMOVE, { detail: data }))
}

export const emitClearAllMarkers = () => {
  eventBus.dispatchEvent(new CustomEvent(MARKER_EVENTS.CLEAR_ALL))
}

export const emitUpdateTrikePosition = (data: UpdateTrikePositionEvent) => {
  eventBus.dispatchEvent(new CustomEvent(MARKER_EVENTS.UPDATE_TRIKE_POSITION, { detail: data }))
}

export const emitUpdateTrikeStatus = (data: UpdateTrikeStatusEvent) => {
  eventBus.dispatchEvent(new CustomEvent(MARKER_EVENTS.UPDATE_TRIKE_STATUS, { detail: data }))
}

export const emitEnqueueLineCreate = (data: EnqueueLineCreateEvent) => {
  eventBus.dispatchEvent(new CustomEvent(MARKER_EVENTS.ENQUEUE_LINE_CREATE, { detail: data }))
}

export const emitEnqueueLineRemove = (data: EnqueueLineRemoveEvent) => {
  eventBus.dispatchEvent(new CustomEvent(MARKER_EVENTS.ENQUEUE_LINE_REMOVE, { detail: data }))
}
