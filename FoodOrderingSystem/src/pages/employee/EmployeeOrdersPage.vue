<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import EmptyState from '@/components/common/EmptyState.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import { EMPLOYEE_ORDER_FILTERS } from '@/constants/domain'
import { useAppStore } from '@/stores/app'
import { useEmployeeStore } from '@/stores/employee'
import { formatCurrency, formatDateTime } from '@/utils/format'

const appStore = useAppStore()
const employeeStore = useEmployeeStore()
const filter = ref<'all' | (typeof EMPLOYEE_ORDER_FILTERS)[number]['value']>('all')

const filteredOrders = computed(() =>
  employeeStore.orders.filter((order) => filter.value === 'all' || order.status === filter.value),
)

async function loadPage() {
  await employeeStore.load(appStore.currentEmployeeId)
}

onMounted(loadPage)
watch(() => appStore.currentEmployeeId, loadPage)
</script>

<template>
  <section class="page-heading-card">
    <div class="screen-brand__name screen-brand__name--large">我的订单</div>
    <p>按状态筛选订单，进入详情可支付、取消或查看退款进度。</p>
  </section>

  <section class="chip-row">
    <button
      v-for="item in EMPLOYEE_ORDER_FILTERS"
      :key="item.value"
      class="chip-button"
      :class="{ 'chip-button--active': filter === item.value }"
      @click="filter = item.value"
    >
      {{ item.label }}
    </button>
  </section>

  <EmptyState v-if="!filteredOrders.length" title="当前筛选下没有订单" description="先去菜单页完成一次下单支付演示。" />

  <section v-else class="phone-card-list">
    <article v-for="order in filteredOrders" :key="order.id" class="order-preview-card">
      <div class="order-preview-card__top">
        <div>
          <div class="order-preview-card__merchant">OrganicCanteen</div>
          <div class="order-preview-card__code">订单编号：#{{ order.sequenceNo }}</div>
        </div>
        <StatusBadge :status="order.status" />
      </div>

      <div class="order-preview-card__item">
        <img :src="order.items[0]?.image" :alt="order.items[0]?.name">
        <div>
          <strong>{{ order.items[0]?.name }}</strong>
          <p>{{ order.items.map((item) => `${item.name} x${item.quantity}`).join(' / ') }}</p>
          <span>{{ formatDateTime(order.createdAt) }}</span>
        </div>
        <strong>{{ formatCurrency(order.amounts.payable) }}</strong>
      </div>

      <div class="order-preview-card__actions">
        <RouterLink class="button-secondary button-secondary--wide" :to="`/employee/orders/${order.id}`">查看详情</RouterLink>
        <RouterLink v-if="order.status === 'pending_payment'" class="button-primary button-primary--wide" :to="`/employee/payment/${order.id}`">
          立即支付
        </RouterLink>
      </div>
    </article>
  </section>
</template>
