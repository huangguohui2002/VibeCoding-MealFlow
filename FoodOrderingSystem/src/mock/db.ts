import type {
  CartItem,
  Dish,
  MockDatabaseState,
  Order,
  OrderStatus,
  PaymentScenario,
} from '@/types/domain'

const STORAGE_KEY = 'food-ordering-system-db'

function createSeedState(): MockDatabaseState {
  const now = Date.now()
  const pickupTime = new Date(now)
  pickupTime.setHours(12, 15, 0, 0)
  const cutoff = new Date(now)
  cutoff.setHours(10, 30, 0, 0)
  if (cutoff.getTime() <= now) {
    cutoff.setDate(cutoff.getDate() + 1)
    pickupTime.setDate(pickupTime.getDate() + 1)
  }

  const baseSessionId = 'session-lunch'

  const dishes: Dish[] = [
    {
      id: 'dish-wagyu',
      merchantId: 'merchant-01',
      category: '主食',
      name: '和牛鲜蔬能量碗',
      description: '慢煎和牛搭配时蔬与温泉蛋，适合中午快速补充能量。',
      basePrice: 45,
      image:
        'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',
      tags: ['热销', '高蛋白'],
      stockTotal: 36,
      soldCount: 6,
      lockedCount: 1,
      status: 'available',
      specs: [
        { id: 'normal', name: '标准份', priceDelta: 0 },
        { id: 'large', name: '大份', priceDelta: 6 },
      ],
    },
    {
      id: 'dish-chicken',
      merchantId: 'merchant-01',
      category: '轻食',
      name: '香煎鸡胸能量碗',
      description: '低脂鸡胸与羽衣甘蓝、藜麦组合，适合清爽午餐。',
      basePrice: 38,
      image:
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
      tags: ['低脂', '推荐'],
      stockTotal: 22,
      soldCount: 3,
      lockedCount: 0,
      status: 'available',
      specs: [
        { id: 'normal', name: '默认', priceDelta: 0 },
        { id: 'extra-protein', name: '加鸡胸', priceDelta: 8 },
      ],
    },
    {
      id: 'dish-noodle',
      merchantId: 'merchant-01',
      category: '主食',
      name: '番茄牛腩乌冬面',
      description: '番茄牛腩汤底浓郁顺口，适合需要热食的工作日午餐。',
      basePrice: 42,
      image:
        'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=800&q=80',
      tags: ['热食', '暖胃'],
      stockTotal: 20,
      soldCount: 8,
      lockedCount: 0,
      status: 'available',
      specs: [
        { id: 'normal', name: '标准份', priceDelta: 0 },
        { id: 'noodle-up', name: '加面', priceDelta: 4 },
      ],
    },
    {
      id: 'dish-juice',
      merchantId: 'merchant-01',
      category: '饮品',
      name: '有机羽衣甘蓝果汁',
      description: '冷榨羽衣甘蓝和青苹果，口感清爽，适合搭配轻食。',
      basePrice: 22,
      image:
        'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?auto=format&fit=crop&w=800&q=80',
      tags: ['冷饮', '维C'],
      stockTotal: 30,
      soldCount: 4,
      lockedCount: 1,
      status: 'available',
      specs: [
        { id: 'normal', name: '标准冷饮', priceDelta: 0 },
        { id: 'less-ice', name: '少冰', priceDelta: 0 },
      ],
    },
    {
      id: 'dish-vegan',
      merchantId: 'merchant-01',
      category: '素食',
      name: '炙烤时蔬能量碗',
      description: '烤南瓜、西兰花与鹰嘴豆组合，提供轻负担的蔬食选择。',
      basePrice: 34,
      image:
        'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80',
      tags: ['素食', '轻负担'],
      stockTotal: 12,
      soldCount: 12,
      lockedCount: 0,
      status: 'sold_out',
      specs: [{ id: 'normal', name: '标准份', priceDelta: 0 }],
    },
  ]

  const baseOrders: Order[] = [
    {
      id: 'order-paid-pending',
      sequenceNo: 'OC-8829',
      employeeId: 'emp-01',
      merchantId: 'merchant-01',
      sessionId: baseSessionId,
      status: 'paid_pending_accept',
      fulfilmentType: 'pickup',
      pickupPointId: 'pickup-b',
      contactName: '张明',
      contactPhone: '13800001111',
      remark: '不要辣',
      items: [
        {
          dishId: 'dish-wagyu',
          specId: 'normal',
          name: '和牛鲜蔬能量碗',
          specName: '标准份',
          category: '主食',
          unitPrice: 45,
          quantity: 1,
          image: dishes[0]!.image,
          subtotal: 45,
        },
      ],
      amounts: {
        itemsTotal: 45,
        deliveryFee: 0,
        subsidy: 12,
        payable: 33,
        refunded: 0,
      },
      paymentExpireAt: new Date(now + 15 * 60 * 1000).toISOString(),
      paymentLastResult: 'success',
      createdAt: new Date(now - 30 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 16 * 60 * 1000).toISOString(),
      paidAt: new Date(now - 16 * 60 * 1000).toISOString(),
      timeline: [
        {
          id: 't-paid-pending-2',
          type: 'paid',
          label: '支付完成',
          description: '订单已支付成功，等待商家接单。',
          at: new Date(now - 16 * 60 * 1000).toISOString(),
        },
        {
          id: 't-paid-pending-1',
          type: 'created',
          label: '提交订单',
          description: '用户已提交午餐订单。',
          at: new Date(now - 18 * 60 * 1000).toISOString(),
        },
      ],
    },
    {
      id: 'order-preparing',
      sequenceNo: 'OC-7712',
      employeeId: 'emp-02',
      merchantId: 'merchant-01',
      sessionId: baseSessionId,
      status: 'preparing',
      fulfilmentType: 'delivery',
      pickupPointId: 'pickup-a',
      contactName: '李思思',
      contactPhone: '13800002222',
      remark: '前台代收',
      items: [
        {
          dishId: 'dish-noodle',
          specId: 'normal',
          name: '番茄牛腩乌冬面',
          specName: '标准份',
          category: '主食',
          unitPrice: 42,
          quantity: 1,
          image: dishes[2]!.image,
          subtotal: 42,
        },
        {
          dishId: 'dish-juice',
          specId: 'less-ice',
          name: '有机羽衣甘蓝果汁',
          specName: '少冰',
          category: '饮品',
          unitPrice: 22,
          quantity: 1,
          image: dishes[3]!.image,
          subtotal: 22,
        },
      ],
      amounts: {
        itemsTotal: 64,
        deliveryFee: 5,
        subsidy: 0,
        payable: 69,
        refunded: 0,
      },
      paymentExpireAt: new Date(now - 30 * 60 * 1000).toISOString(),
      paymentLastResult: 'success',
      createdAt: new Date(now - 80 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 12 * 60 * 1000).toISOString(),
      paidAt: new Date(now - 75 * 60 * 1000).toISOString(),
      timeline: [
        {
          id: 't-preparing-3',
          type: 'preparing',
          label: '备餐中',
          description: '商家正在制作午餐，预计将在 12:15 前出餐。',
          at: new Date(now - 12 * 60 * 1000).toISOString(),
        },
        {
          id: 't-preparing-2',
          type: 'accepted',
          label: '商家已接单',
          description: '订单已进入厨房制作队列。',
          at: new Date(now - 22 * 60 * 1000).toISOString(),
        },
        {
          id: 't-preparing-1',
          type: 'paid',
          label: '支付完成',
          description: '用户已完成在线支付。',
          at: new Date(now - 75 * 60 * 1000).toISOString(),
        },
      ],
    },
    {
      id: 'order-cancel-request',
      sequenceNo: 'OC-23012024-001',
      employeeId: 'emp-01',
      merchantId: 'merchant-01',
      sessionId: baseSessionId,
      status: 'cancel_requested',
      fulfilmentType: 'pickup',
      pickupPointId: 'pickup-b',
      contactName: '张明',
      contactPhone: '13800001111',
      remark: '临时出差',
      items: [
        {
          dishId: 'dish-chicken',
          specId: 'normal',
          name: '香煎鸡胸能量碗',
          specName: '默认',
          category: '轻食',
          unitPrice: 38,
          quantity: 1,
          image: dishes[1]!.image,
          subtotal: 38,
        },
        {
          dishId: 'dish-juice',
          specId: 'normal',
          name: '有机羽衣甘蓝果汁',
          specName: '标准冷饮',
          category: '饮品',
          unitPrice: 22,
          quantity: 1,
          image: dishes[3]!.image,
          subtotal: 22,
        },
      ],
      amounts: {
        itemsTotal: 60,
        deliveryFee: 0,
        subsidy: 12,
        payable: 48,
        refunded: 0,
      },
      paymentExpireAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      paymentLastResult: 'success',
      createdAt: new Date(now - 95 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 6 * 60 * 1000).toISOString(),
      paidAt: new Date(now - 90 * 60 * 1000).toISOString(),
      refund: {
        id: 'refund-order-cancel-request',
        orderId: 'order-cancel-request',
        status: 'pending_review',
        reason: '临时有会议，无法按时取餐。',
        requestedAt: new Date(now - 6 * 60 * 1000).toISOString(),
      },
      previousOperationalStatus: 'preparing',
      timeline: [
        {
          id: 't-cancel-request-3',
          type: 'cancel_requested',
          label: '提交退款申请',
          description: '员工发起取消订单，等待商家审核。',
          at: new Date(now - 6 * 60 * 1000).toISOString(),
        },
        {
          id: 't-cancel-request-2',
          type: 'preparing',
          label: '订单制作中',
          description: '厨房已开始备餐。',
          at: new Date(now - 26 * 60 * 1000).toISOString(),
        },
        {
          id: 't-cancel-request-1',
          type: 'paid',
          label: '支付完成',
          description: '订单支付成功。',
          at: new Date(now - 90 * 60 * 1000).toISOString(),
        },
      ],
    },
    {
      id: 'order-refunded',
      sequenceNo: 'OC-23012024-078',
      employeeId: 'emp-03',
      merchantId: 'merchant-01',
      sessionId: baseSessionId,
      status: 'refunded',
      fulfilmentType: 'pickup',
      pickupPointId: 'pickup-a',
      contactName: '王建国',
      contactPhone: '13800003333',
      remark: '少盐',
      items: [
        {
          dishId: 'dish-chicken',
          specId: 'extra-protein',
          name: '香煎鸡胸能量碗',
          specName: '加鸡胸',
          category: '轻食',
          unitPrice: 46,
          quantity: 1,
          image: dishes[1]!.image,
          subtotal: 46,
        },
      ],
      amounts: {
        itemsTotal: 46,
        deliveryFee: 0,
        subsidy: 0,
        payable: 46,
        refunded: 46,
      },
      paymentExpireAt: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
      paymentLastResult: 'success',
      createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 2.5 * 60 * 60 * 1000).toISOString(),
      paidAt: new Date(now - 2.9 * 60 * 60 * 1000).toISOString(),
      refund: {
        id: 'refund-order-refunded',
        orderId: 'order-refunded',
        status: 'approved',
        reason: '商家备货不足，系统自动退款。',
        requestedAt: new Date(now - 2.8 * 60 * 60 * 1000).toISOString(),
        reviewedAt: new Date(now - 2.7 * 60 * 60 * 1000).toISOString(),
        reviewedBy: 'merchant-01',
      },
      closedReason: 'merchant_rejected',
      timeline: [
        {
          id: 't-refunded-2',
          type: 'refunded',
          label: '退款完成',
          description: '商家拒单后已自动原路退回。',
          at: new Date(now - 2.7 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 't-refunded-1',
          type: 'merchant_rejected',
          label: '商家拒单',
          description: '因库存不足，订单无法继续履约。',
          at: new Date(now - 2.75 * 60 * 60 * 1000).toISOString(),
        },
      ],
    },
  ]

  return {
    employees: [
      { id: 'emp-01', name: '张明', department: '产品部', phone: '13800001111', subsidyBalance: 28 },
      { id: 'emp-02', name: '李思思', department: '研发部', phone: '13800002222', subsidyBalance: 0 },
      { id: 'emp-03', name: '王建国', department: '运营部', phone: '13800003333', subsidyBalance: 18 },
    ],
    merchants: [{ id: 'merchant-01', name: 'OrganicCanteen', supportPhone: '400-888-1212' }],
    pickupPoints: [
      { id: 'pickup-a', name: 'A 取餐口', address: '科技园中庭 A 口' },
      { id: 'pickup-b', name: '科技园北门 B 点', address: '北门 B 点 4 层货架 08 号' },
    ],
    sessions: [
      {
        id: baseSessionId,
        name: '午餐餐次',
        mealType: 'lunch',
        orderDate: pickupTime.toISOString().slice(0, 10),
        cutoffAt: cutoff.toISOString(),
        pickupWindow: `${pickupTime.toISOString().slice(11, 16)}-${new Date(pickupTime.getTime() + 30 * 60 * 1000)
          .toISOString()
          .slice(11, 16)}`,
        subsidyEnabled: true,
        subsidyLimit: 12,
        fulfilmentTypes: ['pickup', 'delivery'],
        isOpen: true,
      },
    ],
    dishes,
    carts: {
      'emp-01': [
        { dishId: 'dish-chicken', specId: 'normal', quantity: 1, sessionId: baseSessionId },
        { dishId: 'dish-juice', specId: 'normal', quantity: 1, sessionId: baseSessionId },
      ],
      'emp-02': [],
      'emp-03': [],
    },
    orders: baseOrders,
    meta: {
      orderSequence: 4,
      updatedAt: new Date(now).toISOString(),
    },
  }
}

function cloneState<T>(value: T): T {
  return structuredClone(value)
}

let memoryState: MockDatabaseState | null = null

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function readPersistedState() {
  if (!canUseStorage()) {
    return null
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as MockDatabaseState
  } catch {
    return null
  }
}

function persistState(state: MockDatabaseState) {
  memoryState = cloneState(state)
  if (canUseStorage()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }
}

function ensureState() {
  if (memoryState) {
    return memoryState
  }

  const stored = readPersistedState()
  memoryState = stored ?? createSeedState()
  return memoryState
}

export function readDb() {
  return cloneState(ensureState())
}

export function writeDb(mutator: (draft: MockDatabaseState) => void) {
  const draft = cloneState(ensureState())
  mutator(draft)
  draft.meta.updatedAt = new Date().toISOString()
  persistState(draft)
  return cloneState(draft)
}

export function resetDb() {
  const fresh = createSeedState()
  persistState(fresh)
  return cloneState(fresh)
}

export function settleDishInventory(dishes: Dish[], items: Order['items'], mode: 'lock' | 'release_lock' | 'commit_sale' | 'revert_sale') {
  items.forEach((item) => {
    const dish = dishes.find((candidate) => candidate.id === item.dishId)
    if (!dish) {
      return
    }

    if (mode === 'lock') {
      dish.lockedCount += item.quantity
    }

    if (mode === 'release_lock') {
      dish.lockedCount = Math.max(dish.lockedCount - item.quantity, 0)
    }

    if (mode === 'commit_sale') {
      dish.lockedCount = Math.max(dish.lockedCount - item.quantity, 0)
      dish.soldCount += item.quantity
    }

    if (mode === 'revert_sale') {
      dish.soldCount = Math.max(dish.soldCount - item.quantity, 0)
    }

    if (dish.stockTotal - dish.soldCount - dish.lockedCount <= 0) {
      dish.status = 'sold_out'
    } else if (dish.status === 'sold_out') {
      dish.status = 'available'
    }
  })
}

export function updateOrderStatus(order: Order, status: OrderStatus, paymentLastResult?: PaymentScenario) {
  order.status = status
  order.updatedAt = new Date().toISOString()
  if (paymentLastResult) {
    order.paymentLastResult = paymentLastResult
  }
}
