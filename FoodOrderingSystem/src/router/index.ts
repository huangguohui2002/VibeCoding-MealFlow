import { createRouter, createWebHistory } from 'vue-router'

import { ROLE_HOME_PATHS } from '@/constants/auth'
import AdminLayout from '@/layouts/admin/AdminLayout.vue'
import EmployeeLayout from '@/layouts/employee/EmployeeLayout.vue'
import MerchantLayout from '@/layouts/merchant/MerchantLayout.vue'
import AdminConsolePage from '@/pages/admin/AdminConsolePage.vue'
import AdminOrderDetailPage from '@/pages/admin/AdminOrderDetailPage.vue'
import LoginPage from '@/pages/auth/LoginPage.vue'
import CartPage from '@/pages/employee/CartPage.vue'
import CheckoutPage from '@/pages/employee/CheckoutPage.vue'
import DishDetailPage from '@/pages/employee/DishDetailPage.vue'
import EmployeeMenuPage from '@/pages/employee/EmployeeMenuPage.vue'
import EmployeeOrderDetailPage from '@/pages/employee/EmployeeOrderDetailPage.vue'
import EmployeeOrdersPage from '@/pages/employee/EmployeeOrdersPage.vue'
import PaymentPage from '@/pages/employee/PaymentPage.vue'
import PaymentResultPage from '@/pages/employee/PaymentResultPage.vue'
import MerchantOpsPage from '@/pages/merchant/MerchantOpsPage.vue'
import MerchantOrderDetailPage from '@/pages/merchant/MerchantOrderDetailPage.vue'
import { useAppStore } from '@/stores/app'
import type { Role } from '@/types/domain'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/login',
      name: 'login',
      component: LoginPage,
      meta: { guestOnly: true },
    },
    {
      path: '/employee',
      component: EmployeeLayout,
      meta: { role: 'employee' },
      children: [
        { path: '', redirect: '/employee/menu' },
        { path: 'menu', name: 'employee-menu', component: EmployeeMenuPage },
        { path: 'dish/:dishId', name: 'employee-dish', component: DishDetailPage },
        { path: 'cart', name: 'employee-cart', component: CartPage },
        { path: 'checkout', name: 'employee-checkout', component: CheckoutPage },
        { path: 'payment/:orderId', name: 'employee-payment', component: PaymentPage },
        { path: 'payment-result/:orderId', name: 'employee-payment-result', component: PaymentResultPage },
        { path: 'orders', name: 'employee-orders', component: EmployeeOrdersPage },
        { path: 'orders/:orderId', name: 'employee-order-detail', component: EmployeeOrderDetailPage },
      ],
    },
    {
      path: '/merchant',
      component: MerchantLayout,
      meta: { role: 'merchant' },
      children: [
        { path: '', redirect: '/merchant/orders/new' },
        { path: 'orders/new', name: 'merchant-new-orders', component: MerchantOpsPage, meta: { section: 'new' } },
        { path: 'orders/preparing', name: 'merchant-preparing', component: MerchantOpsPage, meta: { section: 'preparing' } },
        { path: 'orders/:orderId', name: 'merchant-order-detail', component: MerchantOrderDetailPage },
        { path: 'menu-stock', name: 'merchant-menu-stock', component: MerchantOpsPage, meta: { section: 'stock' } },
        { path: 'refunds', name: 'merchant-refunds', component: MerchantOpsPage, meta: { section: 'refunds' } },
      ],
    },
    {
      path: '/admin',
      component: AdminLayout,
      meta: { role: 'admin' },
      children: [
        { path: '', redirect: '/admin/dashboard' },
        { path: 'dashboard', name: 'admin-dashboard', component: AdminConsolePage, meta: { section: 'dashboard' } },
        { path: 'sessions', name: 'admin-sessions', component: AdminConsolePage, meta: { section: 'sessions' } },
        { path: 'menu', name: 'admin-menu', component: AdminConsolePage, meta: { section: 'menu' } },
        { path: 'stock', name: 'admin-stock', component: AdminConsolePage, meta: { section: 'stock' } },
        { path: 'orders', name: 'admin-orders', component: AdminConsolePage, meta: { section: 'orders' } },
        { path: 'orders/:orderId', name: 'admin-order-detail', component: AdminOrderDetailPage },
        { path: 'export', name: 'admin-export', component: AdminConsolePage, meta: { section: 'export' } },
        { path: 'refunds', name: 'admin-refunds', component: AdminConsolePage, meta: { section: 'refunds' } },
      ],
    },
  ],
})

router.beforeEach((to) => {
  const appStore = useAppStore()
  appStore.initialize()

  const requiredRole = to.matched.find((record) => record.meta.role)?.meta.role as Role | undefined
  const isGuestOnly = to.matched.some((record) => Boolean(record.meta.guestOnly))

  if (!appStore.isAuthenticated && requiredRole) {
    return {
      path: '/login',
      query: {
        redirect: to.fullPath,
      },
    }
  }

  if (appStore.isAuthenticated && isGuestOnly) {
    return ROLE_HOME_PATHS[appStore.role]
  }

  if (requiredRole && appStore.role !== requiredRole) {
    return ROLE_HOME_PATHS[appStore.role]
  }

  return true
})

export default router
