export type Role = 'employee' | 'merchant' | 'admin'

export type FulfilmentType = 'pickup' | 'delivery'

export type DishStatus = 'available' | 'sold_out' | 'off_shelf'

export type PaymentScenario = 'success' | 'failure' | 'timeout'

export type OrderStatus =
  | 'pending_payment'
  | 'closed'
  | 'paid_pending_accept'
  | 'accepted'
  | 'preparing'
  | 'ready_pickup'
  | 'delivering'
  | 'completed'
  | 'cancel_requested'
  | 'rejected'
  | 'refunded'

export type RefundStatus = 'pending_review' | 'approved' | 'rejected'

export interface EmployeeProfile {
  id: string
  name: string
  department: string
  phone: string
  subsidyBalance: number
}

export interface MerchantProfile {
  id: string
  name: string
  supportPhone: string
}

export interface PickupPoint {
  id: string
  name: string
  address: string
}

export interface MealSession {
  id: string
  name: string
  mealType: 'lunch'
  orderDate: string
  cutoffAt: string
  pickupWindow: string
  subsidyEnabled: boolean
  subsidyLimit: number
  fulfilmentTypes: FulfilmentType[]
  isOpen: boolean
}

export interface DishSpec {
  id: string
  name: string
  priceDelta: number
}

export interface Dish {
  id: string
  merchantId: string
  category: string
  name: string
  description: string
  basePrice: number
  image: string
  tags: string[]
  stockTotal: number
  soldCount: number
  lockedCount: number
  status: DishStatus
  specs: DishSpec[]
}

export interface CartItem {
  dishId: string
  specId: string
  quantity: number
  sessionId: string
}

export interface OrderItem {
  dishId: string
  specId: string
  name: string
  specName: string
  category: string
  unitPrice: number
  quantity: number
  image: string
  subtotal: number
}

export interface OrderAmounts {
  itemsTotal: number
  deliveryFee: number
  subsidy: number
  payable: number
  refunded: number
}

export interface RefundRecord {
  id: string
  orderId: string
  status: RefundStatus
  reason: string
  requestedAt: string
  reviewedAt?: string
  reviewedBy?: string
  note?: string
}

export interface OrderTimelineEvent {
  id: string
  type: string
  label: string
  description: string
  at: string
}

export interface Order {
  id: string
  sequenceNo: string
  employeeId: string
  merchantId: string
  sessionId: string
  status: OrderStatus
  fulfilmentType: FulfilmentType
  pickupPointId: string
  contactName: string
  contactPhone: string
  remark: string
  items: OrderItem[]
  amounts: OrderAmounts
  paymentExpireAt: string
  paymentLastResult?: PaymentScenario
  createdAt: string
  updatedAt: string
  paidAt?: string
  closedReason?: string
  merchantActionNote?: string
  refund?: RefundRecord
  timeline: OrderTimelineEvent[]
  previousOperationalStatus?: Extract<OrderStatus, 'accepted' | 'preparing'>
}

export interface MockDatabaseState {
  employees: EmployeeProfile[]
  merchants: MerchantProfile[]
  pickupPoints: PickupPoint[]
  sessions: MealSession[]
  dishes: Dish[]
  carts: Record<string, CartItem[]>
  orders: Order[]
  meta: {
    orderSequence: number
    updatedAt: string
  }
}

export interface EmployeeCheckoutPayload {
  fulfilmentType: FulfilmentType
  pickupPointId: string
  contactName: string
  contactPhone: string
  remark: string
}

export interface MerchantDashboardSnapshot {
  newOrders: Order[]
  preparingOrders: Order[]
  refundOrders: Order[]
  dishes: Dish[]
}

export interface AdminDashboardSnapshot {
  session: MealSession
  dishes: Dish[]
  orders: Order[]
  refunds: Order[]
}

export interface EmployeeMenuSnapshot {
  employee: EmployeeProfile
  session: MealSession
  pickupPoints: PickupPoint[]
  dishes: Dish[]
  cart: CartItem[]
  orders: Order[]
}
