import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { mockApi } from '@/mock/services'
import type { AdminDashboardSnapshot, Order } from '@/types/domain'

export const useAdminStore = defineStore('admin', () => {
  const snapshot = ref<AdminDashboardSnapshot | null>(null)
  const currentOrder = ref<Order | null>(null)
  const exportText = ref('')
  const loading = ref(false)

  const session = computed(() => snapshot.value?.session ?? null)
  const dishes = computed(() => snapshot.value?.dishes ?? [])
  const orders = computed(() => snapshot.value?.orders ?? [])
  const refunds = computed(() => snapshot.value?.refunds ?? [])

  async function load() {
    loading.value = true
    try {
      snapshot.value = await mockApi.getAdminSnapshot()
    } finally {
      loading.value = false
    }
  }

  async function loadOrder(orderId: string) {
    currentOrder.value = await mockApi.getOrder(orderId)
    return currentOrder.value
  }

  async function updateSession(isOpen: boolean, cutoffAt: string) {
    await mockApi.updateSession(isOpen, cutoffAt)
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

  async function exportOrders() {
    exportText.value = await mockApi.exportOrders()
  }

  return {
    snapshot,
    currentOrder,
    exportText,
    loading,
    session,
    dishes,
    orders,
    refunds,
    load,
    loadOrder,
    updateSession,
    updateStock,
    toggleDish,
    exportOrders,
  }
})
