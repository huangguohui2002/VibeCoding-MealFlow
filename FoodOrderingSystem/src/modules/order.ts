import { ORDER_STATUS_LABELS } from '@/constants/domain'
import type {
  CartItem,
  Dish,
  EmployeeProfile,
  MealSession,
  Order,
  OrderAmounts,
  OrderItem,
  OrderStatus,
  RefundRecord,
} from '@/types/domain'

export function getDishSpec(dish: Dish, specId: string) {
  return dish.specs.find((spec) => spec.id === specId) ?? dish.specs[0]
}

export function getDishAvailableStock(dish: Dish) {
  return Math.max(dish.stockTotal - dish.soldCount - dish.lockedCount, 0)
}

export function isDishAvailable(dish: Dish) {
  return dish.status === 'available' && getDishAvailableStock(dish) > 0
}

export function ensureSessionOpen(session: MealSession, now = new Date()) {
  if (!session.isOpen) {
    throw new Error('当前餐次已关闭，暂不可下单。')
  }

  if (now.getTime() >= new Date(session.cutoffAt).getTime()) {
    throw new Error('已经超过当前餐次的截止时间，不能继续下单。')
  }
}

export function buildOrderItems(cart: CartItem[], dishes: Dish[]) {
  return cart.map<OrderItem>((item) => {
    const dish = dishes.find((candidate) => candidate.id === item.dishId)
    if (!dish) {
      throw new Error('购物车里存在已失效菜品，请返回菜单页重新选择。')
    }

    const spec = getDishSpec(dish, item.specId)
    if (!spec) {
      throw new Error(`菜品 ${dish.name} 缺少可用规格。`)
    }

    const unitPrice = dish.basePrice + spec.priceDelta

    return {
      dishId: dish.id,
      specId: spec.id,
      name: dish.name,
      specName: spec.name,
      category: dish.category,
      unitPrice,
      quantity: item.quantity,
      image: dish.image,
      subtotal: unitPrice * item.quantity,
    }
  })
}

export function calculateOrderAmounts(params: {
  items: OrderItem[]
  fulfilmentType: Order['fulfilmentType']
  employee: EmployeeProfile
  session: MealSession
}): OrderAmounts {
  const itemsTotal = params.items.reduce((sum, item) => sum + item.subtotal, 0)
  const deliveryFee = params.fulfilmentType === 'delivery' ? 5 : 0
  const subsidy = params.session.subsidyEnabled
    ? Math.min(params.session.subsidyLimit, params.employee.subsidyBalance, itemsTotal)
    : 0

  return {
    itemsTotal,
    deliveryFee,
    subsidy,
    payable: Math.max(itemsTotal + deliveryFee - subsidy, 0),
    refunded: 0,
  }
}

export function canEmployeeCancel(order: Order) {
  return ['pending_payment', 'paid_pending_accept', 'accepted', 'preparing'].includes(order.status)
}

export function getNextMerchantAction(order: Order) {
  if (order.status === 'paid_pending_accept') {
    return 'accept'
  }

  if (order.status === 'accepted') {
    return 'prepare'
  }

  if (order.status === 'preparing') {
    return order.fulfilmentType === 'pickup' ? 'ready_pickup' : 'delivering'
  }

  if (order.status === 'ready_pickup' || order.status === 'delivering') {
    return 'complete'
  }

  return null
}

export function pushTimeline(order: Order, event: { type: string; label: string; description: string; at: string }) {
  order.timeline.unshift({
    id: `${event.type}-${event.at}-${order.timeline.length + 1}`,
    ...event,
  })
}

export function buildRefund(orderId: string, reason: string, requestedAt: string): RefundRecord {
  return {
    id: `refund-${orderId}`,
    orderId,
    status: 'pending_review',
    reason,
    requestedAt,
  }
}

export function orderStatusLabel(status: OrderStatus) {
  return ORDER_STATUS_LABELS[status]
}

export function buildExportRows(orders: Order[]) {
  const header = ['订单号', '状态', '员工', '餐次', '履约方式', '商品金额', '实付金额', '退款金额', '创建时间']
  const rows = orders.map((order) => [
    order.sequenceNo,
    orderStatusLabel(order.status),
    order.employeeId,
    order.sessionId,
    order.fulfilmentType,
    order.amounts.itemsTotal.toFixed(2),
    order.amounts.payable.toFixed(2),
    order.amounts.refunded.toFixed(2),
    order.createdAt,
  ])

  return [header, ...rows].map((row) => row.join(',')).join('\n')
}
