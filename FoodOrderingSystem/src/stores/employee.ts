import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { getDishSpec } from '@/modules/order'
import { mockApi } from '@/mock/services'
import type { EmployeeCheckoutPayload, EmployeeMenuSnapshot, Order, PaymentScenario } from '@/types/domain'

export const useEmployeeStore = defineStore('employee', () => {
  const snapshot = ref<EmployeeMenuSnapshot | null>(null)
  const currentOrder = ref<Order | null>(null)
  const loading = ref(false)
  const paymentOutcome = ref<PaymentScenario | null>(null)

  const employee = computed(() => snapshot.value?.employee ?? null)
  const session = computed(() => snapshot.value?.session ?? null)
  const pickupPoints = computed(() => snapshot.value?.pickupPoints ?? [])
  const dishes = computed(() => snapshot.value?.dishes ?? [])
  const orders = computed(() => snapshot.value?.orders ?? [])

  const cartLines = computed(() =>
    (snapshot.value?.cart ?? [])
      .map((item) => {
        const dish = dishes.value.find((candidate) => candidate.id === item.dishId)
        if (!dish) {
          return null
        }
        const spec = getDishSpec(dish, item.specId)
        return {
          ...item,
          dish,
          spec,
          unitPrice: dish.basePrice + (spec?.priceDelta ?? 0),
          subtotal: (dish.basePrice + (spec?.priceDelta ?? 0)) * item.quantity,
        }
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item)),
  )

  const cartSummary = computed(() => {
    const itemsTotal = cartLines.value.reduce((sum, item) => sum + item.subtotal, 0)
    const subsidy = Math.min(session.value?.subsidyLimit ?? 0, employee.value?.subsidyBalance ?? 0, itemsTotal)
    return {
      count: cartLines.value.reduce((sum, item) => sum + item.quantity, 0),
      itemsTotal,
      subsidy,
      payable: Math.max(itemsTotal - subsidy, 0),
    }
  })

  async function load(employeeId: string) {
    loading.value = true
    try {
      snapshot.value = await mockApi.getEmployeeSnapshot(employeeId)
    } finally {
      loading.value = false
    }
  }

  async function refresh(employeeId: string) {
    snapshot.value = await mockApi.getEmployeeSnapshot(employeeId)
  }

  async function addToCart(employeeId: string, dishId: string, specId: string, quantity = 1) {
    if (!session.value) {
      throw new Error('当前没有有效午餐餐次。')
    }
    await mockApi.addToCart(employeeId, session.value.id, dishId, specId, quantity)
    await refresh(employeeId)
  }

  async function updateQuantity(employeeId: string, dishId: string, specId: string, quantity: number) {
    await mockApi.updateCartQuantity(employeeId, dishId, specId, quantity)
    await refresh(employeeId)
  }

  async function clearCart(employeeId: string) {
    await mockApi.clearCart(employeeId)
    await refresh(employeeId)
  }

  async function createOrder(employeeId: string, payload: EmployeeCheckoutPayload) {
    const order = await mockApi.createOrder(employeeId, payload)
    currentOrder.value = order
    await refresh(employeeId)
    return order
  }

  async function payOrder(employeeId: string, orderId: string, scenario: PaymentScenario) {
    const result = await mockApi.payOrder(orderId, scenario)
    paymentOutcome.value = result.outcome
    currentOrder.value = result.order
    await refresh(employeeId)
    return result
  }

  async function loadOrder(employeeId: string, orderId: string) {
    currentOrder.value = await mockApi.getOrder(orderId)
    await refresh(employeeId)
    return currentOrder.value
  }

  async function cancelOrder(employeeId: string, orderId: string, reason: string) {
    currentOrder.value = await mockApi.cancelOrder(orderId, reason)
    await refresh(employeeId)
    return currentOrder.value
  }

  return {
    snapshot,
    currentOrder,
    loading,
    paymentOutcome,
    employee,
    session,
    pickupPoints,
    dishes,
    orders,
    cartLines,
    cartSummary,
    load,
    refresh,
    addToCart,
    updateQuantity,
    clearCart,
    createOrder,
    payOrder,
    loadOrder,
    cancelOrder,
  }
})
