<script setup lang="ts">
console.log('MapView script setup starting...')
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { MAP_CONFIG } from '@/config/mapconfig'
import { useTrikeStore } from '@/stores/trikes'
import { usePassengerStore } from '@/stores/passengers'
import {
  eventBus,
  MARKER_EVENTS,
  type CreateMarkerEvent,
  type RemoveMarkerEvent,
  type UpdateTrikePositionEvent,
  type UpdateTrikeStatusEvent,
  type EnqueueLineCreateEvent,
  type EnqueueLineRemoveEvent,
} from '@/utils/eventBus'
import L, { Map as LeafletMap, Marker, Polyline, DivIcon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { onMounted, ref, watch } from 'vue'

// Store connections
const trikeStore = useTrikeStore()
const passengerStore = usePassengerStore()

// Map and marker management
const mapContainer = ref<HTMLDivElement | null>(null)
const map = ref<LeafletMap | null>(null)

// Marker tracking
const markers = ref({
  appear: new Map<string, Marker>(),
  load: new Map<string, Marker>(),
  dropoff: new Map<string, Marker>(),
  trikes: new Map<string, Marker>(),
  enqueueLines: new Map<string, { trikeId: string; line: Polyline }>(),
})

// Marker styles
const MARKER_STYLES = {
  APPEAR: {
    passenger: {
      className: 'passenger-appear-marker',
      html: `<div style="
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: red;

      "></div>`,
    },
    trike: {
      className: 'trike-appear-marker',
      html: `<div style="
        width: 12px;
        height: 12px;
        border-radius: 50%;
        border: 4px solid green;
        background-color: transparent;
      "></div>`,
    },
  },
  LOAD: {
    className: 'load-marker',
    html: `<div style="
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background-color: orange;
    "></div>`,
  },
  DROP_OFF: {
    className: 'dropoff-marker',
    html: `<div style="
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background-color: green;
    "></div>`,
  },
  TRIKE: {
    DEFAULT: {
      className: 'trike-marker-default',
      html: `<div style="
        width: 12px;
        height: 12px;
        border-radius: 50%;
        border: 4px solid green;
        background-color: transparent;
      "></div>`,
    },
    ENQUEUED: {
      className: 'trike-marker-enqueued',
      html: `<div style="
        width: 12px;
        height: 12px;
        border-radius: 50%;
        border: 4px solid red;
        background-color: transparent;
      "></div>`,
    },
    SERVING: {
      className: 'trike-marker-serving',
      html: `<div style="
        width: 12px;
        height: 12px;
        border-radius: 50%;
        border: 4px solid orange;
        background-color: transparent;
      "></div>`,
    },
  },
}

// ID formatting helpers (match status components)
function formatTrikeId(trikeId: string): string {
  const match = trikeId.match(/trike_(\d+)/)
  return match ? `t${match[1]}` : trikeId
}

function formatPassengerId(passengerId: string): string {
  const match = passengerId.match(/passenger_(\d+)/)
  return match ? `p${match[1]}` : passengerId
}

// Initialize map
onMounted(() => {
  console.log('MapView component mounted')
  console.log(
    'Initial store data - Trikes:',
    trikeStore.trikes.length,
    'Passengers:',
    passengerStore.passengers.length,
  )

  if (mapContainer.value) {
    map.value = L.map(mapContainer.value).setView(MAP_CONFIG.center, MAP_CONFIG.zoom)

    L.tileLayer(MAP_CONFIG.tileLayer, {
      maxZoom: MAP_CONFIG.maxZoom,
      attribution: MAP_CONFIG.attribution,
    }).addTo(map.value as L.Map)

    console.log('Map initialized successfully')

    // Set up event listeners for marker events
    eventBus.addEventListener(MARKER_EVENTS.CREATE, (e: Event) => {
      const event = e as CustomEvent<CreateMarkerEvent>
      const { type, entityId, location, entityType } = event.detail
      console.log(`MapView received CREATE_MARKER event: ${type} for ${entityId} (${entityType})`)
      createMarker(type, entityId, location, entityType)
    })

    eventBus.addEventListener(MARKER_EVENTS.REMOVE, (e: Event) => {
      const event = e as CustomEvent<RemoveMarkerEvent>
      const { type, entityId } = event.detail
      console.log(`MapView received REMOVE_MARKER event: ${type} for ${entityId}`)
      removeMarker(type, entityId)
    })

    eventBus.addEventListener(MARKER_EVENTS.CLEAR_ALL, () => {
      clearAllMarkers()
    })

    eventBus.addEventListener(MARKER_EVENTS.UPDATE_TRIKE_POSITION, (e: Event) => {
      const event = e as CustomEvent<UpdateTrikePositionEvent>
      const { trikeId, position } = event.detail
      updateTrikePosition(trikeId, position)
    })

    eventBus.addEventListener(MARKER_EVENTS.UPDATE_TRIKE_STATUS, (e: Event) => {
      const event = e as CustomEvent<UpdateTrikeStatusEvent>
      const { trikeId, status } = event.detail
      updateTrikeStatus(trikeId, status)
    })

    // Enqueue line events
    eventBus.addEventListener(MARKER_EVENTS.ENQUEUE_LINE_CREATE, (e: Event) => {
      const event = e as CustomEvent<EnqueueLineCreateEvent>
      const { trikeId, passengerId } = event.detail
      console.log('[MapView] Received ENQUEUE_LINE_CREATE', { trikeId, passengerId })
      createOrUpdateEnqueueLine(trikeId, passengerId)
    })

    eventBus.addEventListener(MARKER_EVENTS.ENQUEUE_LINE_REMOVE, (e: Event) => {
      const event = e as CustomEvent<EnqueueLineRemoveEvent>
      const { passengerId } = event.detail
      console.log('[MapView] Received ENQUEUE_LINE_REMOVE', { passengerId })
      removeEnqueueLine(passengerId)
    })

    console.log('MapView event listeners set up')
  } else {
    console.error('Map container not found!')
  }
})

// Marker creation function
const createMarker = (
  type: 'appear' | 'load' | 'dropoff',
  entityId: string,
  location: number[],
  entityType: 'passenger' | 'trike',
) => {
  console.log(`Creating ${type} marker for ${entityId} (${entityType}) at location:`, location)

  if (!map.value) {
    console.error('Map not initialized!')
    return
  }

  const [lng, lat] = location
  const position: [number, number] = [lat, lng]

  let iconConfig
  if (type === 'appear') {
    if (entityType === 'trike') {
      iconConfig = MARKER_STYLES.TRIKE.DEFAULT
    } else {
      iconConfig = MARKER_STYLES.APPEAR[entityType]
    }
  } else if (type === 'load') {
    iconConfig = MARKER_STYLES.LOAD
  } else {
    iconConfig = MARKER_STYLES.DROP_OFF
  }

  const marker: Marker = L.marker(position, {
    icon: L.divIcon({
      className: iconConfig.className,
      html: iconConfig.html,
      iconSize: entityType === 'trike' ? [12,12] : [8,8],
      iconAnchor: entityType === 'trike' ? [6,6] : [4,4],
    }),
  }) as Marker
  // Add to map with type cast for type-safety
  (marker as any).addTo(map.value as any)

  // Bind tooltip content
  if (entityType === 'trike') {
    const trikeId = entityId
    const trike = trikeStore.trikes.find((t) => t.id === trikeId)
    const passengers = trike
      ? Array.from(trike.currentPassengers.values()).map(formatPassengerId)
      : []
    const tooltip =
      passengers.length > 0
        ? `${formatTrikeId(trikeId)} [${passengers.join(' ')}]`
        : `${formatTrikeId(trikeId)}`
    marker.bindTooltip(tooltip, {
      direction: 'top',
    })
  } else {
    const eventLabel = type === 'appear' ? 'APPEAR' : type === 'load' ? 'LOAD' : 'DROP-OFF'
    const tooltip = `${formatPassengerId(entityId)} ${eventLabel}`
    marker.bindTooltip(tooltip, {
      direction: 'top',
    })
  }

  // Store trike markers in markers.trikes, others in their respective type maps
  if (entityType === 'trike') {
    markers.value.trikes.set(entityId, marker)
    console.log(`Trike marker added to map and stored in markers.trikes for ${entityId}`)
  } else {
    markers.value[type].set(entityId, marker)
    console.log(`Marker added to map and stored in markers.${type} for ${entityId}`)
  }
}

// Marker removal function
const removeMarker = (type: 'appear' | 'load' | 'dropoff', entityId: string) => {
  const marker = markers.value[type].get(entityId)
  if (marker) {
    marker.remove()
    markers.value[type].delete(entityId)
  }
}

// Update trike position
const updateTrikePosition = (trikeId: string, position: number[]) => {
  const marker = markers.value.trikes.get(trikeId)
  if (marker) {
    const [lng, lat] = position
    marker.setLatLng([lat, lng])
    // console.log(`Updated trike ${trikeId} position to:`, position)

    // Update any enqueue line attached to this trike
    updateEnqueueLinesForTrike(trikeId)
  } else {
    console.log(
      `Trike marker not found for ${trikeId}. Available trike markers:`,
      Array.from(markers.value.trikes.keys()),
    )
  }
}

// Update trike status (color)
const updateTrikeStatus = (trikeId: string, status: 'DEFAULT' | 'ENQUEUED' | 'SERVING') => {
  const marker = markers.value.trikes.get(trikeId)
  if (marker) {
    const iconConfig = MARKER_STYLES.TRIKE[status]
    const newIcon: DivIcon = L.divIcon({
      className: iconConfig.className,
      html: iconConfig.html,
    })
    marker.setIcon(newIcon)
    console.log(`Updated trike ${trikeId} status to ${status}`)

    // Update tooltip to reflect current onboard passengers
    const trike = trikeStore.trikes.find((t) => t.id === trikeId)
    const passengers = trike
      ? Array.from(trike.currentPassengers.values()).map(formatPassengerId)
      : []
    const tooltip =
      passengers.length > 0
        ? `${formatTrikeId(trikeId)} [${passengers.join(' ')}]`
        : `${formatTrikeId(trikeId)}`
    const existing = marker.getTooltip?.()
    if (existing && typeof existing.setContent === 'function') {
      existing.setContent(tooltip)
    } else {
      marker.bindTooltip(tooltip, {
        direction: 'top',
      })
    }
  } else {
    console.log(`Trike marker not found for ${trikeId} when updating status`)
  }
}

// Clear all markers
const clearAllMarkers = () => {
  // Remove passenger/trike markers
  markers.value.appear.forEach((marker) => marker.remove())
  markers.value.appear.clear()
  markers.value.load.forEach((marker) => marker.remove())
  markers.value.load.clear()
  markers.value.dropoff.forEach((marker) => marker.remove())
  markers.value.dropoff.clear()
  markers.value.trikes.forEach((marker) => marker.remove())
  markers.value.trikes.clear()

  // Remove enqueue lines
  markers.value.enqueueLines.forEach((data) => data.line.remove())
  markers.value.enqueueLines.clear()
}

// Enqueue line helpers
const createOrUpdateEnqueueLine = (trikeId: string, passengerId: string) => {
  if (!map.value) return

  const trikeMarker = markers.value.trikes.get(trikeId)
  const passengerMarker = markers.value.appear.get(passengerId)
  if (!trikeMarker || !passengerMarker) {
    // Assume ordering guarantees; if missing, skip silently
    console.warn('[MapView] Cannot create enqueue line - missing markers', {
      trikeId,
      hasTrikeMarker: !!trikeMarker,
      passengerId,
      hasPassengerMarker: !!passengerMarker,
      appearKeys: Array.from(markers.value.appear.keys()),
      trikeKeys: Array.from(markers.value.trikes.keys()),
    })
    return
  }

  // If a line already exists for this passenger, remove it first
  const existing = markers.value.enqueueLines.get(passengerId)
  if (existing) {
    console.log('[MapView] Removing existing enqueue line for passenger', passengerId)
    existing.line.remove()
    markers.value.enqueueLines.delete(passengerId)
  }

  const trikePos = L.latLng(trikeMarker.getLatLng())
  const passengerPos = L.latLng(passengerMarker.getLatLng())
  console.log('[MapView] Creating enqueue line (normalized)', {
    trikeId,
    passengerId,
    trikePos: { lat: trikePos.lat, lng: trikePos.lng },
    passengerPos: { lat: passengerPos.lat, lng: passengerPos.lng },
  })
  const line: Polyline = L.polyline([trikePos, passengerPos], {
    color: 'red',
    weight: 4,
    opacity: 0.8,
    interactive: false,
    className: 'enqueue-line',
    dashArray: '5, 10',
    lineCap: 'butt',
    lineJoin: 'miter',
    pane: 'markerPane',
  }) as Polyline
  // Add to map with type cast for type-safety
  (line as any).addTo(map.value as any)

  // Ensure line is on top and log DOM attachment
  try {
    line.bringToFront()
    const pathEl = (line as any)._path
    console.log('[MapView] Enqueue line DOM attached:', !!pathEl)
    if (pathEl) {
      const computed = window.getComputedStyle(pathEl)
      console.log('[MapView] Enqueue line styles:', {
        stroke: computed.stroke,
        strokeWidth: computed.strokeWidth,
        opacity: computed.opacity,
        display: computed.display,
        visibility: computed.visibility,
      })
      const pane = pathEl.closest('.leaflet-pane') as HTMLElement | null
      console.log('[MapView] Enqueue line parent pane:', pane?.className)
    }
    console.log('[MapView] Enqueue line latlngs:', line.getLatLngs())
  } catch (e) {
    console.warn('[MapView] bringToFront/log failed', e)
  }

  markers.value.enqueueLines.set(passengerId, { trikeId, line })
  console.log('[MapView] Enqueue line stored', {
    passengerId,
    trikeId,
    total: markers.value.enqueueLines.size,
  })
}

const removeEnqueueLine = (passengerId: string) => {
  const data = markers.value.enqueueLines.get(passengerId)
  if (!data) return
  console.log('[MapView] Removing enqueue line for passenger', passengerId)
  data.line.remove()
  markers.value.enqueueLines.delete(passengerId)
}

const updateEnqueueLinesForTrike = (trikeId: string) => {
  const trikeMarker = markers.value.trikes.get(trikeId)
  if (!trikeMarker) return
  const trikePos = L.latLng(trikeMarker.getLatLng())

  markers.value.enqueueLines.forEach((data, passengerId) => {
    if (data.trikeId !== trikeId) return
    const passengerMarker = markers.value.appear.get(passengerId)
    if (!passengerMarker) {
      // Passenger has been loaded; remove the line
      console.log('[MapView] Auto-removing enqueue line (passenger loaded)', { passengerId })
      data.line.remove()
      markers.value.enqueueLines.delete(passengerId)
      return
    }
    // Recompute latlngs each frame to keep endpoints centered on markers
    const passengerPos = L.latLng(passengerMarker.getLatLng())
    data.line.setLatLngs([trikePos, passengerPos])
  })
}

// No longer needed - stores handle marker events via event bus

// Watch for simulation changes to clear markers (only when trikes are cleared, not when loaded)
watch(
  () => trikeStore.trikes.length,
  (newLength, oldLength) => {
    // Only clear markers when trike count goes to 0 (simulation reset)
    if (newLength === 0 && oldLength > 0) {
      clearAllMarkers()
    }
  },
)
</script>

<template>
  <Card class="">
    <CardHeader class="flex items-center"
      ><div class="rounded-xs bg-primary size-2"></div>
      <span class="text-sm">MAP VIEW</span></CardHeader
    >
    <CardContent class="bg-background p-3 border-b border-t border-border py-4">
      <div class="bg-black rounded-md overflow-auto max-h-[500px]">
        <div ref="mapContainer" class="w-full h-[400px]"></div>
      </div>
    </CardContent>
  </Card>
</template>
