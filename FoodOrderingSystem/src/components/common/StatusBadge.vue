<script setup lang="ts">
import { computed } from 'vue'

import { ORDER_STATUS_LABELS, ORDER_STATUS_TONES } from '@/constants/domain'
import type { OrderStatus } from '@/types/domain'

const props = defineProps<{
  status: OrderStatus
}>()

const label = computed(() => ORDER_STATUS_LABELS[props.status])
const tone = computed(() => ORDER_STATUS_TONES[props.status])
</script>

<template>
  <span class="status-badge" :class="`status-badge--${tone}`">{{ label }}</span>
</template>
