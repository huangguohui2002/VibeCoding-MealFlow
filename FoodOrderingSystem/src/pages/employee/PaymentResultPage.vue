<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import StatusBadge from '@/components/common/StatusBadge.vue'
import { useAppStore } from '@/stores/app'
import { useEmployeeStore } from '@/stores/employee'
import { formatCurrency, formatDateTime } from '@/utils/format'

const route = useRoute()
const appStore = useAppStore()
const employeeStore = useEmployeeStore()

const outcome = computed(() => String(route.query.outcome || employeeStore.paymentOutcome || 'success'))

async function loadPage() {
  await employeeStore.loadOrder(appStore.currentEmployeeId, String(route.params.orderId))
}

onMounted(loadPage)
watch(() => route.params.orderId, loadPage)
</script>

<template>
  <section class="result-card">
    <div class="result-card__icon" :class="{ 'result-card__icon--danger': outcome !== 'success' }">
      <span class="material-symbols-outlined">
        {{ outcome === 'success' ? 'check' : outcome === 'failure' ? 'close' : 'schedule' }}
      </span>
    </div>

    <h2>
      {{
        outcome === 'success'
          ? '支付成功'
          : outcome === 'failure'
            ? '支付失败'
            : '支付超时'
      }}
    </h2>

    <span class="status-pill status-pill--soft">
      {{
        outcome === 'success'
          ? '等待商家接单'
          : outcome === 'failure'
            ? '可再次发起支付'
            : '订单已自动关闭'
      }}
    </span>
  </section>

  <section class="phone-panel payment-result-panel">
    <div class="line-item">
      <span>订单编号</span>
      <strong>{{ employeeStore.currentOrder?.sequenceNo }}</strong>
    </div>
    <div class="line-item">
      <span>支付时间</span>
      <strong>{{ formatDateTime(employeeStore.currentOrder?.updatedAt) }}</strong>
    </div>
    <div class="line-item">
      <span>支付方式</span>
      <strong>企业卡余额</strong>
    </div>
    <div class="line-item" v-if="employeeStore.currentOrder">
      <span>订单金额</span>
      <strong>{{ formatCurrency(employeeStore.currentOrder.amounts.payable) }}</strong>
    </div>
    <div v-if="employeeStore.currentOrder" class="result-card__badge-row">
      <StatusBadge :status="employeeStore.currentOrder.status" />
    </div>
  </section>

  <section class="phone-card-list">
    <RouterLink class="button-primary button-primary--wide" :to="`/employee/orders/${route.params.orderId}`">查看订单</RouterLink>
    <RouterLink v-if="outcome === 'failure'" class="button-secondary button-secondary--wide" :to="`/employee/payment/${route.params.orderId}`">
      重新支付
    </RouterLink>
    <RouterLink class="button-ghost button-ghost--wide" to="/employee/menu">返回首页</RouterLink>
  </section>
</template>
