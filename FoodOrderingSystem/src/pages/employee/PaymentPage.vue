<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import { PAYMENT_SCENARIOS } from '@/constants/domain'
import { useAppStore } from '@/stores/app'
import { useEmployeeStore } from '@/stores/employee'
import { formatCountdown, formatCurrency } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const employeeStore = useEmployeeStore()
const scenario = ref<'success' | 'failure' | 'timeout'>('success')

const order = computed(() => employeeStore.currentOrder)

async function loadPage() {
  try {
    await employeeStore.loadOrder(appStore.currentEmployeeId, String(route.params.orderId))
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function pay() {
  if (!order.value) {
    return
  }

  try {
    const result = await employeeStore.payOrder(appStore.currentEmployeeId, order.value.id, scenario.value)
    await router.push(`/employee/payment-result/${order.value.id}?outcome=${result.outcome}`)
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

onMounted(loadPage)
watch(() => route.params.orderId, loadPage)
</script>

<template>
  <EmptyState v-if="!order" title="待支付订单不存在" description="该订单可能已超时关闭或已被处理。">
    <RouterLink class="button-primary" to="/employee/orders">返回订单</RouterLink>
  </EmptyState>

  <div v-else class="payment-page">
    <section class="phone-panel phone-panel--hero">
      <div class="panel-title-row">
        <div>
          <div class="phone-eyebrow">支付订单</div>
          <h3>{{ order.sequenceNo }}</h3>
        </div>
        <StatusBadge :status="order.status" />
      </div>

      <div class="hero-stat-grid">
        <article class="hero-stat-card hero-stat-card--light">
          <span>应付金额</span>
          <strong>{{ formatCurrency(order.amounts.payable) }}</strong>
        </article>
        <article class="hero-stat-card hero-stat-card--light">
          <span>剩余支付时间</span>
          <strong>{{ formatCountdown(order.paymentExpireAt, appStore.now) }}</strong>
        </article>
      </div>
    </section>

    <section class="phone-panel payment-page__scenario-panel">
      <div class="panel-title-row">
        <h3>支付结果模拟</h3>
        <span>演示用途</span>
      </div>

      <div class="phone-card-list">
        <button
          v-for="item in PAYMENT_SCENARIOS"
          :key="item.value"
          class="scenario-card"
          :class="{ 'scenario-card--active': scenario === item.value }"
          @click="scenario = item.value"
        >
          <strong>{{ item.label }}</strong>
          <p>{{ item.desc }}</p>
        </button>
      </div>
    </section>

    <section class="bottom-summary-bar payment-page__actions">
      <RouterLink class="button-secondary" to="/employee/orders">稍后再付</RouterLink>
      <button class="button-primary" :disabled="order.status !== 'pending_payment'" @click="pay">立即支付</button>
    </section>
  </div>
</template>

<style scoped>
.payment-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.payment-page__scenario-panel {
  padding-bottom: 132px;
}
</style>
