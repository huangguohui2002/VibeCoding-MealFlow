<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAppStore } from '@/stores/app'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()

const employeeName = computed(() => appStore.currentUser?.displayName ?? '员工账号')
const employeeInitial = computed(() => employeeName.value.slice(0, 1).toUpperCase())
const pageTitle = computed(() => {
  const path = route.path
  if (path.includes('/cart')) return '购物车'
  if (path.includes('/checkout')) return '确认订单'
  if (path.includes('/payment-result')) return '支付结果'
  if (path.includes('/payment')) return '支付订单'
  if (path.includes('/orders/') && !path.endsWith('/orders')) return '订单详情'
  if (path.endsWith('/orders')) return '我的订单'
  if (path.includes('/dish/')) return '菜品详情'
  return '今日午餐'
})

async function logout() {
  appStore.logout()
  await router.replace('/login')
}
</script>

<template>
  <div class="screen-shell screen-shell--employee">
    <header class="employee-topbar">
      <div class="employee-topbar__brand">
        <div class="employee-topbar__avatar">{{ employeeInitial }}</div>
        <div class="employee-topbar__title">{{ pageTitle }}</div>
      </div>

      <button class="employee-topbar__action" type="button" aria-label="退出登录" @click="logout">
        <span class="material-symbols-outlined">logout</span>
      </button>
    </header>

    <main class="screen-main employee-shell__main">
      <RouterView />
    </main>

    <nav class="employee-nav" aria-label="员工端底部导航">
      <RouterLink class="employee-nav__item" to="/employee/menu">
        <span class="material-symbols-outlined">restaurant</span>
        <span>点餐</span>
      </RouterLink>

      <RouterLink class="employee-nav__item" to="/employee/cart">
        <span class="material-symbols-outlined">shopping_cart</span>
        <span>购物车</span>
      </RouterLink>

      <RouterLink class="employee-nav__item" to="/employee/orders">
        <span class="material-symbols-outlined">receipt_long</span>
        <span>订单</span>
      </RouterLink>
    </nav>

    <div v-if="appStore.message" class="screen-toast screen-toast--employee">
      {{ appStore.message }}
    </div>
  </div>
</template>
