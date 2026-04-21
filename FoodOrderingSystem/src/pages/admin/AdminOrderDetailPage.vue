<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import { useAdminStore } from '@/stores/admin'
import { useAppStore } from '@/stores/app'
import { formatCurrency, formatDateTime } from '@/utils/format'

const route = useRoute()
const appStore = useAppStore()
const adminStore = useAdminStore()
const order = computed(() => adminStore.currentOrder)

async function loadPage() {
  try {
    await adminStore.loadOrder(String(route.params.orderId))
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

onMounted(loadPage)
watch(() => route.params.orderId, loadPage)
</script>

<template>
  <EmptyState v-if="!order" title="未找到订单详情" description="请返回订单查询页重新选择。" />

  <template v-else>
    <section class="admin-surface-card admin-detail-hero">
      <div class="panel-title-row">
        <div>
          <h3>{{ order.sequenceNo }}</h3>
          <p>{{ order.contactName }} / {{ order.contactPhone }}</p>
        </div>
        <StatusBadge :status="order.status" />
      </div>

      <div class="admin-simple-grid admin-simple-grid--detail">
        <div class="line-item">
          <span>员工</span>
          <strong>{{ order.employeeId }}</strong>
        </div>
        <div class="line-item">
          <span>创建时间</span>
          <strong>{{ formatDateTime(order.createdAt) }}</strong>
        </div>
        <div class="line-item">
          <span>履约方式</span>
          <strong>{{ order.fulfilmentType === 'pickup' ? '到点自取' : '配送到点' }}</strong>
        </div>
        <div class="line-item">
          <span>实付金额</span>
          <strong>{{ formatCurrency(order.amounts.payable) }}</strong>
        </div>
      </div>
    </section>

    <section class="admin-surface-card admin-detail-items">
      <div class="panel-title-row">
        <div>
          <h3>订单商品</h3>
          <span>按参考风格重做为卡片式明细列表</span>
        </div>
      </div>
      <div class="admin-order-items">
        <article v-for="item in order.items" :key="`${item.dishId}-${item.specId}`" class="admin-order-item">
          <img :src="item.image" :alt="item.name">
          <div class="admin-order-item__body">
            <strong>{{ item.name }}</strong>
            <p>{{ item.specName }} / {{ item.category }}</p>
          </div>
          <div class="admin-order-item__meta">
            <span>x{{ item.quantity }}</span>
            <strong>{{ formatCurrency(item.subtotal) }}</strong>
          </div>
        </article>
      </div>
    </section>

    <section class="admin-surface-card admin-detail-timeline">
      <div class="panel-title-row">
        <div>
          <h3>订单时间线</h3>
          <span>还原原型里的轻浮雕时间流效果</span>
        </div>
      </div>
      <div class="timeline-list">
        <div v-for="event in order.timeline" :key="event.id" class="timeline-list__item">
          <strong>{{ event.label }}</strong>
          <p>{{ event.description }}</p>
          <span>{{ formatDateTime(event.at) }}</span>
        </div>
      </div>
    </section>
  </template>
</template>
