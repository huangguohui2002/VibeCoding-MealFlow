<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import { canEmployeeCancel } from '@/modules/order'
import { useAppStore } from '@/stores/app'
import { useEmployeeStore } from '@/stores/employee'
import { formatCurrency, formatDateTime } from '@/utils/format'

const route = useRoute()
const appStore = useAppStore()
const employeeStore = useEmployeeStore()

const order = computed(() => employeeStore.currentOrder)

async function loadPage() {
  try {
    await employeeStore.loadOrder(appStore.currentEmployeeId, String(route.params.orderId))
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function cancelOrder() {
  if (!order.value) {
    return
  }

  try {
    const reason =
      order.value.status === 'accepted' || order.value.status === 'preparing'
        ? '临时调整安排，申请取消并退款。'
        : '计划有变，取消当前订单。'
    await employeeStore.cancelOrder(appStore.currentEmployeeId, order.value.id, reason)
    appStore.notify('已提交取消申请。')
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

onMounted(loadPage)
watch(() => route.params.orderId, loadPage)
</script>

<template>
  <EmptyState v-if="!order" title="订单不存在" description="订单可能已被关闭或演示数据已重置。">
    <RouterLink class="button-primary" to="/employee/orders">返回订单列表</RouterLink>
  </EmptyState>

  <template v-else>
    <section class="phone-panel phone-panel--hero">
      <div class="panel-title-row">
        <div>
          <h3>{{ order.status === 'preparing' ? '正在为您准备午餐' : '订单详情' }}</h3>
          <p>{{ order.fulfilmentType === 'pickup' ? '预计 12:15 送达您的自提点' : '配送中，请保持电话畅通' }}</p>
        </div>
        <StatusBadge :status="order.status" />
      </div>

      <div class="progress-steps">
        <div class="progress-steps__item progress-steps__item--active">下单</div>
        <div class="progress-steps__item progress-steps__item--active">支付</div>
        <div class="progress-steps__item progress-steps__item--active">接单</div>
        <div class="progress-steps__item" :class="{ 'progress-steps__item--active': ['preparing', 'ready_pickup', 'completed', 'cancel_requested', 'refunded'].includes(order.status) }">制作</div>
        <div class="progress-steps__item" :class="{ 'progress-steps__item--active': ['ready_pickup', 'delivering', 'completed'].includes(order.status) }">
          {{ order.fulfilmentType === 'pickup' ? '自取' : '配送' }}
        </div>
      </div>
    </section>

    <section class="two-col-cards">
      <article class="info-card">
        <span class="material-symbols-outlined">location_on</span>
        <strong>取餐地点</strong>
        <p>{{ order.pickupPointId }}</p>
      </article>
      <article class="info-card">
        <span class="material-symbols-outlined">schedule</span>
        <strong>配送时段</strong>
        <p>{{ formatDateTime(order.updatedAt) }}</p>
      </article>
    </section>

    <section class="phone-panel">
      <div class="panel-title-row">
        <h3>商品明细</h3>
        <span>订单号：{{ order.sequenceNo }}</span>
      </div>
      <div class="checkout-line" v-for="item in order.items" :key="`${item.dishId}-${item.specId}`">
        <div class="checkout-line__left">
          <img :src="item.image" :alt="item.name">
          <div>
            <strong>{{ item.name }}</strong>
            <p>{{ item.specName }} x{{ item.quantity }}</p>
          </div>
        </div>
        <strong>{{ formatCurrency(item.subtotal) }}</strong>
      </div>
      <div class="summary-table">
        <div class="line-item">
          <span>小计</span>
          <strong>{{ formatCurrency(order.amounts.itemsTotal) }}</strong>
        </div>
        <div class="line-item">
          <span>配送费</span>
          <strong>{{ formatCurrency(order.amounts.deliveryFee) }}</strong>
        </div>
        <div class="line-item">
          <span>员工餐福利立减</span>
          <strong class="line-item__danger">-{{ formatCurrency(order.amounts.subsidy) }}</strong>
        </div>
        <div class="line-item line-item--total">
          <span>合计支付</span>
          <strong>{{ formatCurrency(order.amounts.payable) }}</strong>
        </div>
      </div>
    </section>

    <section class="phone-panel">
      <div class="panel-title-row">
        <h3>备注信息</h3>
      </div>
      <p>{{ order.remark || '暂无备注。' }}</p>
      <div class="timeline-list">
        <div v-for="event in order.timeline" :key="event.id" class="timeline-list__item">
          <strong>{{ event.label }}</strong>
          <p>{{ event.description }}</p>
          <span>{{ formatDateTime(event.at) }}</span>
        </div>
      </div>
    </section>

    <section class="bottom-summary-bar">
      <RouterLink v-if="order.status === 'pending_payment'" class="button-secondary" :to="`/employee/payment/${order.id}`">
        继续支付
      </RouterLink>
      <button class="button-primary" :disabled="!canEmployeeCancel(order)" @click="cancelOrder">
        {{ order.status === 'accepted' || order.status === 'preparing' ? '申请退款' : '取消订单' }}
      </button>
    </section>
  </template>
</template>
