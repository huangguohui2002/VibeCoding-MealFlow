import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { mockApi } from '@/mock/services'
import type { MerchantDashboardSnapshot, Order } from '@/types/domain'

export const useMerchantStore = defineStore('merchant', () => {
  const snapshot = ref<MerchantDashboardSnapshot | null>(null)
  const currentOrder = ref<Order | null>(null)
  const loading = ref(false)

  const newOrders = computed(() => snapshot.value?.newOrders ?? [])
  const preparingOrders = computed(() => snapshot.value?.preparingOrders ?? [])
  const refundOrders = computed(() => snapshot.value?.refundOrders ?? [])
  const dishes = computed(() => snapshot.value?.dishes ?? [])

  async function load() {
    loading.value = true
    try {
      snapshot.value = await mockApi.getMerchantSnapshot()
    } finally {
      loading.value = false
    }
  }

  async function loadOrder(orderId: string) {
    currentOrder.value = await mockApi.getOrder(orderId)
    return currentOrder.value
  }

  async function accept(orderId: string) {
    await mockApi.acceptOrder(orderId)
    await load()
  }

  async function reject(orderId: string, note: string) {
    await mockApi.rejectOrder(orderId, note)
    await load()
  }

  async function advance(orderId: string) {
    await mockApi.advanceOrder(orderId)
    await load()
  }

  async function reviewRefund(orderId: string, approve: boolean, note: string) {
    await mockApi.reviewRefund(orderId, approve, note)
    await load()
  }

  async function updateStock(dishId: string, stockTotal: number) {
    await mockApi.updateDishStock(dishId, stockTotal)
    await load()
  }

  async function toggleDish(dishId: string) {
    await mockApi.toggleDishStatus(dishId)
    await load()
  }

  return {
    snapshot,
    currentOrder,
    loading,
    newOrders,
    preparingOrders,
    refundOrders,
    dishes,
    load,
    loadOrder,
    accept,
    reject,
    advance,
    reviewRefund,
    updateStock,
    toggleDish,
  }
})
