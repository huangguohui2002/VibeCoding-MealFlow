<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import { useAppStore } from '@/stores/app'
import { useEmployeeStore } from '@/stores/employee'
import { formatCurrency, formatTime } from '@/utils/format'

const router = useRouter()
const appStore = useAppStore()
const employeeStore = useEmployeeStore()

async function loadPage() {
  try {
    await employeeStore.load(appStore.currentEmployeeId)
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function updateQuantity(dishId: string, specId: string, quantity: number) {
  try {
    await employeeStore.updateQuantity(appStore.currentEmployeeId, dishId, specId, quantity)
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function clearCart() {
  await employeeStore.clearCart(appStore.currentEmployeeId)
  appStore.notify('购物车已清空。')
}

onMounted(loadPage)
watch(() => appStore.currentEmployeeId, loadPage)
</script>

<template>
  <EmptyState
    v-if="!employeeStore.cartLines.length"
    title="购物车是空的"
    description="先去菜单页添加想吃的午餐，再回来结算。"
  >
    <RouterLink class="button-primary" to="/employee/menu">去点餐</RouterLink>
  </EmptyState>

  <template v-else>
    <section class="soft-banner">
      <div class="soft-banner__icon">
        <span class="material-symbols-outlined">schedule</span>
      </div>
      <div>
        <strong>今日午餐，{{ formatTime(employeeStore.session?.cutoffAt) }} 截单</strong>
      </div>
      <button class="button-ghost button-ghost--compact" @click="clearCart">清空</button>
    </section>

    <section class="phone-card-list">
      <article v-for="item in employeeStore.cartLines" :key="`${item.dishId}-${item.specId}`" class="cart-item-card">
        <img class="cart-item-card__image" :src="item.dish.image" :alt="item.dish.name">
        <div class="cart-item-card__body">
          <h3>{{ item.dish.name }}</h3>
          <p>规格：{{ item.spec?.name }}</p>
          <strong>{{ formatCurrency(item.unitPrice) }}</strong>
        </div>
        <div class="cart-item-card__stepper">
          <button class="stepper-button" @click="updateQuantity(item.dishId, item.specId, item.quantity - 1)">-</button>
          <span>{{ item.quantity }}</span>
          <button class="stepper-button" @click="updateQuantity(item.dishId, item.specId, item.quantity + 1)">+</button>
        </div>
      </article>
    </section>

    <section class="phone-panel">
      <div class="line-item">
        <span>企业补贴</span>
        <strong class="line-item__danger">-{{ formatCurrency(employeeStore.cartSummary.subsidy) }}</strong>
      </div>
      <div class="line-item">
        <span>新员工优惠券</span>
        <strong class="line-item__muted">已使用</strong>
      </div>
    </section>

    <section class="phone-panel">
      <div class="line-item">
        <span>商品小计</span>
        <strong>{{ formatCurrency(employeeStore.cartSummary.itemsTotal) }}</strong>
      </div>
      <div class="line-item">
        <span>配送费</span>
        <strong>¥0.00</strong>
      </div>
      <div class="line-item line-item--total">
        <span>总计</span>
        <strong>{{ formatCurrency(employeeStore.cartSummary.payable) }}</strong>
      </div>
    </section>

    <section class="bottom-summary-bar">
      <div>
        <div class="phone-eyebrow">最终价格</div>
        <strong>{{ formatCurrency(employeeStore.cartSummary.payable) }}</strong>
      </div>
      <button class="button-primary" @click="router.push('/employee/checkout')">去结算</button>
    </section>
  </template>
</template>
