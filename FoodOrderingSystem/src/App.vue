<script setup lang="ts">
import { onMounted } from 'vue'

import { useAppStore } from '@/stores/app'

const appStore = useAppStore()

onMounted(() => {
  appStore.initialize()
})
</script>

<template>
  <RouterView />
</template>
