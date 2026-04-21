import {
  buildExportRows,
  buildOrderItems,
  buildRefund,
  calculateOrderAmounts,
  canEmployeeCancel,
  ensureSessionOpen,
  getDishAvailableStock,
  getNextMerchantAction,
  pushTimeline,
} from '@/modules/order'
import { readDb, resetDb, settleDishInventory, updateOrderStatus, writeDb } from '@/mock/db'
import type {
  AdminDashboardSnapshot,
  EmployeeCheckoutPayload,
  EmployeeMenuSnapshot,
  MerchantDashboardSnapshot,
  Order,
  OrderStatus,
  PaymentScenario,
} from '@/types/domain'

function delay<T>(result: T, ms = 120) {
  return new Promise<T>((resolve) => {
    window.setTimeout(() => resolve(result), ms)
  })
}

function requireOrder(orderId: string) {
  const order = readDb().orders.find((item) => item.id === orderId)
  if (!order) {
    throw new Error('订单不存在或已被移除。')
  }
  return order
}

export function syncExpiredOrders() {
  return writeDb((draft) => {
    const now = Date.now()
    draft.orders.forEach((order) => {
      if (order.status !== 'pending_payment') {
        return
      }

      if (new Date(order.paymentExpireAt).getTime() > now) {
        return
      }

      updateOrderStatus(order, 'closed', 'timeout')
      order.closedReason = 'payment_timeout'
      settleDishInventory(draft.dishes, order.items, 'release_lock')
      pushTimeline(order, {
        type: 'timeout',
        label: '支付超时关闭',
        description: '超过 15 分钟未支付，系统自动关闭订单并释放库存。',
        at: new Date().toISOString(),
      })
    })
  })
}

export const mockApi = {
  async reset() {
    return delay(resetDb(), 80)
  },

  async getEmployeeSnapshot(employeeId: string): Promise<EmployeeMenuSnapshot> {
    syncExpiredOrders()
    const state = readDb()
    const employee = state.employees.find((item) => item.id === employeeId)
    const session = state.sessions[0]

    if (!employee || !session) {
      throw new Error('缺少员工或餐次基础数据。')
    }

    return delay({
      employee,
      session,
      pickupPoints: state.pickupPoints,
      dishes: state.dishes,
      cart: state.carts[employeeId] ?? [],
      orders: state.orders
        .filter((item) => item.employeeId === employeeId)
        .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)),
    })
  },

  async getDish(dishId: string) {
    syncExpiredOrders()
    const dish = readDb().dishes.find((item) => item.id === dishId)
    if (!dish) {
      throw new Error('菜品不存在。')
    }
    return delay(dish)
  },

  async addToCart(employeeId: string, sessionId: string, dishId: string, specId: string, quantity: number) {
    syncExpiredOrders()
    const nextState = writeDb((draft) => {
      const session = draft.sessions.find((item) => item.id === sessionId)
      const dish = draft.dishes.find((item) => item.id === dishId)
      if (!session || !dish) {
        throw new Error('当前菜品或餐次不存在。')
      }

      ensureSessionOpen(session)
      if (dish.status !== 'available') {
        throw new Error('菜品已售罄或已下架。')
      }

      const stock = getDishAvailableStock(dish)
      if (quantity > stock) {
        throw new Error('库存不足，无法加入购物车。')
      }

      draft.carts[employeeId] ??= []
      const currentItems = draft.carts[employeeId]
      const foreignSessionItem = currentItems.find((item) => item.sessionId !== sessionId)
      if (foreignSessionItem) {
        throw new Error('购物车按餐次隔离，请先清空其他餐次的商品。')
      }

      const existing = currentItems.find((item) => item.dishId === dishId && item.specId === specId)
      const nextQuantity = (existing?.quantity ?? 0) + quantity
      if (nextQuantity > stock) {
        throw new Error('加入后数量将超过可售库存。')
      }

      if (existing) {
        existing.quantity = nextQuantity
      } else {
        currentItems.push({ dishId, specId, quantity, sessionId })
      }
    })

    return delay(nextState.carts[employeeId] ?? [])
  },

  async updateCartQuantity(employeeId: string, dishId: string, specId: string, quantity: number) {
    syncExpiredOrders()
    const nextState = writeDb((draft) => {
      const currentItems = draft.carts[employeeId] ?? []
      const target = currentItems.find((item) => item.dishId === dishId && item.specId === specId)
      if (!target) {
        throw new Error('购物车商品不存在。')
      }

      const dish = draft.dishes.find((item) => item.id === dishId)
      if (!dish) {
        throw new Error('菜品不存在。')
      }

      if (quantity <= 0) {
        draft.carts[employeeId] = currentItems.filter((item) => !(item.dishId === dishId && item.specId === specId))
        return
      }

      if (quantity > getDishAvailableStock(dish)) {
        throw new Error('库存不足，无法修改为该数量。')
      }

      target.quantity = quantity
    })

    return delay(nextState.carts[employeeId] ?? [])
  },

  async clearCart(employeeId: string) {
    const nextState = writeDb((draft) => {
      draft.carts[employeeId] = []
    })

    return delay(nextState.carts[employeeId] ?? [])
  },

  async createOrder(employeeId: string, payload: EmployeeCheckoutPayload) {
    syncExpiredOrders()
    let createdOrderId = ''
    const nextState = writeDb((draft) => {
      const employee = draft.employees.find((item) => item.id === employeeId)
      const session = draft.sessions[0]
      const merchant = draft.merchants[0]
      const cart = draft.carts[employeeId] ?? []
      if (!employee || !session || !merchant) {
        throw new Error('员工或餐次信息缺失。')
      }

      ensureSessionOpen(session)
      if (cart.length === 0) {
        throw new Error('购物车为空，无法提交订单。')
      }

      const items = buildOrderItems(cart, draft.dishes)
      items.forEach((item) => {
        const dish = draft.dishes.find((candidate) => candidate.id === item.dishId)
        if (!dish || item.quantity > getDishAvailableStock(dish)) {
          throw new Error(`${item.name} 库存不足，请返回购物车调整数量。`)
        }
      })

      draft.meta.orderSequence += 1
      const timestamp = new Date().toISOString()
      const orderId = `order-${draft.meta.orderSequence}`
      createdOrderId = orderId
      const sequenceNo = `OC-${String(draft.meta.orderSequence).padStart(4, '0')}`
      const amounts = calculateOrderAmounts({
        items,
        fulfilmentType: payload.fulfilmentType,
        employee,
        session,
      })

      const order: Order = {
        id: orderId,
        sequenceNo,
        employeeId,
        merchantId: merchant.id,
        sessionId: session.id,
        status: 'pending_payment',
        fulfilmentType: payload.fulfilmentType,
        pickupPointId: payload.pickupPointId,
        contactName: payload.contactName,
        contactPhone: payload.contactPhone,
        remark: payload.remark,
        items,
        amounts,
        paymentExpireAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        createdAt: timestamp,
        updatedAt: timestamp,
        timeline: [],
      }

      pushTimeline(order, {
        type: 'created',
        label: '提交订单成功',
        description: '订单已创建，等待支付。',
        at: timestamp,
      })

      settleDishInventory(draft.dishes, items, 'lock')
      draft.orders.unshift(order)
      draft.carts[employeeId] = []
    })

    const createdOrder = nextState.orders.find((item) => item.id === createdOrderId)
    if (!createdOrder) {
      throw new Error('订单创建失败，请重试。')
    }

    return delay(createdOrder)
  },

  async payOrder(orderId: string, scenario: PaymentScenario) {
    syncExpiredOrders()
    let outcome: PaymentScenario = scenario

    const nextState = writeDb((draft) => {
      const order = draft.orders.find((item) => item.id === orderId)
      if (!order) {
        throw new Error('订单不存在。')
      }

      if (order.status !== 'pending_payment') {
        throw new Error('当前订单不是待支付状态。')
      }

      if (Date.now() >= new Date(order.paymentExpireAt).getTime()) {
        outcome = 'timeout'
      }

      if (outcome === 'success') {
        updateOrderStatus(order, 'paid_pending_accept', 'success')
        order.paidAt = new Date().toISOString()
        settleDishInventory(draft.dishes, order.items, 'commit_sale')
        pushTimeline(order, {
          type: 'paid',
          label: '支付成功',
          description: '订单进入待接单状态。',
          at: new Date().toISOString(),
        })
        return
      }

      if (outcome === 'failure') {
        order.paymentLastResult = 'failure'
        order.updatedAt = new Date().toISOString()
        pushTimeline(order, {
          type: 'payment_failed',
          label: '支付失败',
          description: '订单仍保留为待支付，可再次尝试。',
          at: new Date().toISOString(),
        })
        return
      }

      updateOrderStatus(order, 'closed', 'timeout')
      order.closedReason = 'payment_timeout'
      settleDishInventory(draft.dishes, order.items, 'release_lock')
      pushTimeline(order, {
        type: 'payment_timeout',
        label: '支付超时',
        description: '系统关闭待支付订单并释放库存。',
        at: new Date().toISOString(),
      })
    })

    const order = nextState.orders.find((item) => item.id === orderId)
    if (!order) {
      throw new Error('支付结果未找到订单。')
    }

    return delay({ order, outcome })
  },

  async cancelOrder(orderId: string, reason: string) {
    syncExpiredOrders()
    const nextState = writeDb((draft) => {
      const order = draft.orders.find((item) => item.id === orderId)
      if (!order) {
        throw new Error('订单不存在。')
      }

      if (!canEmployeeCancel(order)) {
        throw new Error('当前订单状态不支持取消。')
      }

      if (order.status === 'pending_payment') {
        updateOrderStatus(order, 'closed')
        order.closedReason = 'user_cancelled'
        settleDishInventory(draft.dishes, order.items, 'release_lock')
        pushTimeline(order, {
          type: 'cancelled',
          label: '取消待支付订单',
          description: reason,
          at: new Date().toISOString(),
        })
        return
      }

      if (order.status === 'paid_pending_accept') {
        updateOrderStatus(order, 'refunded')
        order.amounts.refunded = order.amounts.payable
        order.refund = {
          id: `refund-${order.id}`,
          orderId: order.id,
          status: 'approved',
          reason,
          requestedAt: new Date().toISOString(),
          reviewedAt: new Date().toISOString(),
          reviewedBy: order.employeeId,
        }
        settleDishInventory(draft.dishes, order.items, 'revert_sale')
        pushTimeline(order, {
          type: 'auto_refund',
          label: '接单前取消并自动退款',
          description: reason,
          at: new Date().toISOString(),
        })
        return
      }

      order.previousOperationalStatus = order.status === 'accepted' ? 'accepted' : 'preparing'
      updateOrderStatus(order, 'cancel_requested')
      order.refund = buildRefund(order.id, reason, new Date().toISOString())
      pushTimeline(order, {
        type: 'refund_pending',
        label: '发起退款申请',
        description: '已接单或备餐中的订单进入人工审核流程。',
        at: new Date().toISOString(),
      })
    })

    return delay(nextState.orders.find((item) => item.id === orderId)!)
  },

  async getOrder(orderId: string) {
    syncExpiredOrders()
    return delay(requireOrder(orderId))
  },

  async acceptOrder(orderId: string) {
    syncExpiredOrders()
    const nextState = writeDb((draft) => {
      const order = draft.orders.find((item) => item.id === orderId)
      if (!order || order.status !== 'paid_pending_accept') {
        throw new Error('只有待接单状态的订单可以接单。')
      }

      updateOrderStatus(order, 'accepted')
      pushTimeline(order, {
        type: 'accepted',
        label: '商家已接单',
        description: '订单已进入制作队列。',
        at: new Date().toISOString(),
      })
    })

    return delay(nextState.orders.find((item) => item.id === orderId)!)
  },

  async rejectOrder(orderId: string, note: string) {
    syncExpiredOrders()
    const nextState = writeDb((draft) => {
      const order = draft.orders.find((item) => item.id === orderId)
      if (!order || order.status !== 'paid_pending_accept') {
        throw new Error('当前订单不可拒单。')
      }

      updateOrderStatus(order, 'refunded')
      order.closedReason = 'merchant_rejected'
      order.merchantActionNote = note
      order.amounts.refunded = order.amounts.payable
      order.refund = {
        id: `refund-${order.id}`,
        orderId: order.id,
        status: 'approved',
        reason: note,
        requestedAt: new Date().toISOString(),
        reviewedAt: new Date().toISOString(),
        reviewedBy: order.merchantId,
      }
      settleDishInventory(draft.dishes, order.items, 'revert_sale')
      pushTimeline(order, {
        type: 'merchant_rejected',
        label: '商家拒单并退款',
        description: note,
        at: new Date().toISOString(),
      })
    })

    return delay(nextState.orders.find((item) => item.id === orderId)!)
  },

  async advanceOrder(orderId: string) {
    syncExpiredOrders()
    const nextState = writeDb((draft) => {
      const order = draft.orders.find((item) => item.id === orderId)
      if (!order) {
        throw new Error('订单不存在。')
      }

      const nextAction = getNextMerchantAction(order)
      if (!nextAction) {
        throw new Error('当前状态没有可推进的下一步。')
      }

      const actionMap: Record<string, OrderStatus> = {
        accept: 'accepted',
        prepare: 'preparing',
        ready_pickup: 'ready_pickup',
        delivering: 'delivering',
        complete: 'completed',
      }

      const nextStatus = actionMap[nextAction]
      if (!nextStatus) {
        throw new Error('无法识别下一状态。')
      }

      updateOrderStatus(order, nextStatus)
      pushTimeline(order, {
        type: nextAction,
        label:
          nextAction === 'prepare'
            ? '开始备餐'
            : nextAction === 'ready_pickup'
              ? '已出餐待自取'
              : nextAction === 'delivering'
                ? '配送中'
                : nextAction === 'complete'
                  ? '订单已完成'
                  : '状态已更新',
        description: '商家在工作台完成状态推进。',
        at: new Date().toISOString(),
      })
    })

    return delay(nextState.orders.find((item) => item.id === orderId)!)
  },

  async reviewRefund(orderId: string, approve: boolean, note: string) {
    syncExpiredOrders()
    const nextState = writeDb((draft) => {
      const order = draft.orders.find((item) => item.id === orderId)
      if (!order || order.status !== 'cancel_requested' || !order.refund) {
        throw new Error('当前订单没有待审核退款。')
      }

      order.refund.reviewedAt = new Date().toISOString()
      order.refund.reviewedBy = order.merchantId
      order.refund.note = note

      if (approve) {
        order.refund.status = 'approved'
        updateOrderStatus(order, 'refunded')
        order.amounts.refunded = order.amounts.payable
        settleDishInventory(draft.dishes, order.items, 'revert_sale')
        pushTimeline(order, {
          type: 'refund_approved',
          label: '商家同意退款',
          description: note || '订单取消并完成退款。',
          at: new Date().toISOString(),
        })
        return
      }

      order.refund.status = 'rejected'
      updateOrderStatus(order, order.previousOperationalStatus ?? 'preparing')
      pushTimeline(order, {
        type: 'refund_rejected',
        label: '商家驳回退款',
        description: note || '订单恢复原履约状态。',
        at: new Date().toISOString(),
      })
    })

    return delay(nextState.orders.find((item) => item.id === orderId)!)
  },

  async getMerchantSnapshot(): Promise<MerchantDashboardSnapshot> {
    syncExpiredOrders()
    const state = readDb()
    return delay({
      newOrders: state.orders.filter((item) => item.status === 'paid_pending_accept'),
      preparingOrders: state.orders.filter((item) =>
        ['accepted', 'preparing', 'ready_pickup', 'delivering'].includes(item.status),
      ),
      refundOrders: state.orders.filter((item) => item.status === 'cancel_requested' || item.refund),
      dishes: state.dishes,
    })
  },

  async getAdminSnapshot(): Promise<AdminDashboardSnapshot> {
    syncExpiredOrders()
    const state = readDb()
    const session = state.sessions[0]
    if (!session) {
      throw new Error('餐次不存在。')
    }

    return delay({
      session,
      dishes: state.dishes,
      orders: state.orders,
      refunds: state.orders.filter((item) => item.refund),
    })
  },

  async updateSession(isOpen: boolean, cutoffAt: string) {
    const nextState = writeDb((draft) => {
      const session = draft.sessions[0]
      if (!session) {
        throw new Error('当前没有可配置餐次。')
      }
      session.isOpen = isOpen
      session.cutoffAt = cutoffAt
    })
    return delay(nextState.sessions[0])
  },

  async updateDishStock(dishId: string, stockTotal: number) {
    const nextState = writeDb((draft) => {
      const dish = draft.dishes.find((item) => item.id === dishId)
      if (!dish) {
        throw new Error('菜品不存在。')
      }
      dish.stockTotal = Math.max(stockTotal, dish.soldCount)
      if (dish.status !== 'off_shelf') {
        dish.status = dish.stockTotal - dish.soldCount - dish.lockedCount <= 0 ? 'sold_out' : 'available'
      }
    })
    return delay(nextState.dishes.find((item) => item.id === dishId)!)
  },

  async toggleDishStatus(dishId: string) {
    const nextState = writeDb((draft) => {
      const dish = draft.dishes.find((item) => item.id === dishId)
      if (!dish) {
        throw new Error('菜品不存在。')
      }
      dish.status = dish.status === 'off_shelf' ? 'available' : 'off_shelf'
    })
    return delay(nextState.dishes.find((item) => item.id === dishId)!)
  },

  async exportOrders() {
    syncExpiredOrders()
    const rows = buildExportRows(readDb().orders)
    return delay(rows, 60)
  },
}
