<script setup lang="ts">
import ParametersSidebar from '@/components/ParametersSidebar.vue'
import ResultsSidebar from '@/components/ResultsSidebar.vue'
import ControlBar from '@/components/ControlBar.vue'
</script>

<template>
  <div class="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:px-6">
    <!-- Left Sidebar -->
    <div class="hidden lg:block lg:col-span-2">
      <div class="py-6 sticky top-0 max-h-[calc(100vh-4rem)] overflow-auto">
        <ParametersSidebar />
      </div>
    </div>

    <!-- Main Content -->
    <div class="col-span-1 lg:col-span-8 border-1 bg-background">
      <div class="">
        <slot />
      </div>
      <ControlBar />
    </div>

    <!-- Right Sidebar -->
    <div class="hidden lg:block lg:col-span-2">
      <div class="py-6 sticky top-0 max-h-[calc(100vh-4rem)] overflow-auto">
        <ResultsSidebar />
      </div>
    </div>
  </div>
</template>
