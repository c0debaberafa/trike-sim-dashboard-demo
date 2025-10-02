<script setup lang="ts">
import DesktopLayout from '@/components/DesktopLayout.vue'
import Dashboard from '@/components/Dashboard.vue'
import SidebarProvider from './components/ui/sidebar/SidebarProvider.vue'
import GaugeIcon from './components/icons/GaugeIcon.vue'
import FileDropdown from './components/FileDropdown.vue'

const header = {
  description: 'Frame-by-frame sim visualizer',
}
</script>

<template>
  <SidebarProvider>
    <div class="flex flex-col relative w-full min-h-full bg-sidebar dark">
      <!-- Layout with slot -->
      <DesktopLayout>
        <!-- Header -->
        <div
          class="flex items-center lg:items-baseline gap-2.5 md:gap-4 px-4 md:px-6 py-3 md:pb-4 lg:pt-7 sticky top-0 bg-background/40 z-[2000] border-b border-t border-border backdrop-blur-md"
        >
          <div class="rounded bg-primary size-7 md:size-9 flex items-center justify-center">
            <GaugeIcon />
          </div>
          <h1 class="text-xl lg:text-4xl font-display leading-[1]">TRIKE SIM</h1>
          <!-- <span class="ml-auto text-xs md:text-sm text-muted-foreground">
            {{ header.description }}
          </span> -->
          <FileDropdown />
        </div>
        <Dashboard />
      </DesktopLayout>
    </div>
  </SidebarProvider>
</template>
