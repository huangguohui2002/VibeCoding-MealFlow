import type { OrderStatus, PaymentScenario, Role } from '@/types/domain'

export const APP_ROLES: Array<{ value: Role; label: string; path: string }> = [
  { value: 'employee', label: '员工端', path: '/employee/menu' },
  { value: 'merchant', label: '商家端', path: '/merchant/orders/new' },
  { value: 'admin', label: '管理后台', path: '/admin/dashboard' },
]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: '待支付',
  closed: '已关闭',
  paid_pending_accept: '待接单',
  accepted: '已接单',
  preparing: '备餐中',
  ready_pickup: '待自取',
  delivering: '待配送',
  completed: '已完成',
  cancel_requested: '退款中',
  rejected: '已拒单',
  refunded: '已退款',
}

export const ORDER_STATUS_TONES: Record<OrderStatus, 'default' | 'accent' | 'warning' | 'danger'> = {
  pending_payment: 'warning',
  closed: 'default',
  paid_pending_accept: 'accent',
  accepted: 'accent',
  preparing: 'accent',
  ready_pickup: 'accent',
  delivering: 'accent',
  completed: 'accent',
  cancel_requested: 'warning',
  rejected: 'danger',
  refunded: 'default',
}

export const PAYMENT_SCENARIOS: Array<{ value: PaymentScenario; label: string; desc: string }> = [
  { value: 'success', label: '支付成功', desc: '订单进入商家待接单队列，并正式扣减库存。' },
  { value: 'failure', label: '支付失败', desc: '保留待支付订单，用户可以再次发起支付。' },
  { value: 'timeout', label: '支付超时', desc: '系统关闭订单，并释放此前锁定的库存。' },
]

export const EMPLOYEE_ORDER_FILTERS: Array<{ value: OrderStatus | 'all'; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'pending_payment', label: '待支付' },
  { value: 'paid_pending_accept', label: '待接单' },
  { value: 'preparing', label: '备餐中' },
  { value: 'ready_pickup', label: '待自取' },
  { value: 'completed', label: '已完成' },
  { value: 'closed', label: '已关闭' },
  { value: 'refunded', label: '已退款' },
]

export const MERCHANT_NAV = [
  { label: '新订单', path: '/merchant/orders/new' },
  { label: '出餐管理', path: '/merchant/orders/preparing' },
  { label: '菜品管理', path: '/merchant/menu-stock' },
  { label: '退款申请', path: '/merchant/refunds' },
]

export const ADMIN_NAV = [
  { label: '工作台', path: '/admin/dashboard' },
  { label: '餐次管理', path: '/admin/sessions' },
  { label: '菜单管理', path: '/admin/menu' },
  { label: '库存管理', path: '/admin/stock' },
  { label: '订单中心', path: '/admin/orders' },
  { label: '退款与异常', path: '/admin/refunds' },
  { label: '补贴配置', path: '/admin/export' },
  // { label: '系统规则', path: '/admin/export' },
]
