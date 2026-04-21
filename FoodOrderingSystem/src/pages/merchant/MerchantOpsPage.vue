<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import AppInput from '@/components/form/AppInput.vue'
import { getDishAvailableStock, getNextMerchantAction } from '@/modules/order'
import { useAppStore } from '@/stores/app'
import { useMerchantStore } from '@/stores/merchant'
import { formatCurrency, formatDateTime, groupBy } from '@/utils/format'

const route = useRoute()
const appStore = useAppStore()
const merchantStore = useMerchantStore()

const section = computed(() => String(route.meta.section || 'new'))
const groupedPreparing = computed(() => groupBy(merchantStore.preparingOrders, (item) => item.status))

async function loadPage() {
  try {
    await merchantStore.load()
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function accept(orderId: string) {
  await merchantStore.accept(orderId)
  appStore.notify('订单已接单。')
}

async function reject(orderId: string) {
  await merchantStore.reject(orderId, '当前菜品库存不足，系统已自动退款。')
  appStore.notify('已拒单并自动退款。')
}

async function advance(orderId: string) {
  await merchantStore.advance(orderId)
  appStore.notify('订单状态已推进。')
}

async function approveRefund(orderId: string) {
  await merchantStore.reviewRefund(orderId, true, '同意员工取消申请，系统执行退款。')
  appStore.notify('已同意退款。')
}

async function rejectRefund(orderId: string) {
  await merchantStore.reviewRefund(orderId, false, '餐品接近完成，暂不支持取消。')
  appStore.notify('已驳回退款申请。')
}

async function toggleDish(dishId: string) {
  await merchantStore.toggleDish(dishId)
  appStore.notify('菜品上架状态已更新。')
}

async function changeStock(dishId: string, nextValue: string) {
  await merchantStore.updateStock(dishId, Number(nextValue))
  appStore.notify('库存已更新。')
}

onMounted(loadPage)
watch(() => route.fullPath, loadPage)
</script>

<template>
  <section class="page-heading-card page-heading-card--merchant">
    <div class="screen-brand__name screen-brand__name--large">
      {{
        section === 'new'
          ? '新订单'
          : section === 'preparing'
            ? '出餐管理'
            : section === 'stock'
              ? '菜品管理'
              : '退款申请'
      }}
    </div>
    <p v-if="section === 'new'">欢迎回来，今日已有 {{ merchantStore.newOrders.length }} 笔待处理订单。</p>
    <p v-else-if="section === 'preparing'">按状态推进订单，从接单到出餐一屏完成。</p>
    <p v-else-if="section === 'stock'">查看库存、上下架状态，并进行快速调整。</p>
    <p v-else>处理退款和取消申请，保留完整审核记录。</p>
  </section>

  <template v-if="section === 'new'">
    <section class="metric-strip metric-strip--stacked">
      <article class="metric-tile metric-tile--dark">
        <span>新订单</span>
        <strong>{{ merchantStore.newOrders.length }}</strong>
      </article>
      <article class="metric-tile">
        <span>备餐中</span>
        <strong>{{ merchantStore.preparingOrders.length }}</strong>
      </article>
      <article class="metric-tile metric-tile--danger">
        <span>待处理退款</span>
        <strong>{{ merchantStore.refundOrders.length }}</strong>
      </article>
    </section>

    <EmptyState v-if="!merchantStore.newOrders.length" title="暂无新订单" description="员工支付成功后，会在这里出现待接单订单。" />

    <section v-else class="phone-card-list">
      <article v-for="order in merchantStore.newOrders" :key="order.id" class="merchant-order-card">
        <div class="merchant-order-card__meta">
          <span>#{{ order.sequenceNo }}</span>
          <span class="merchant-order-card__time">{{ formatDateTime(order.updatedAt) }}</span>
        </div>

        <div class="merchant-order-card__body">
          <div>
            <h3>{{ order.contactName }}</h3>
            <p>{{ order.items.map((item) => `${item.name} x${item.quantity}`).join(' / ') }}</p>
          </div>
          <strong>{{ formatCurrency(order.amounts.payable) }}</strong>
        </div>

        <div class="merchant-order-card__actions">
          <button class="button-secondary" @click="reject(order.id)">拒单</button>
          <button class="button-primary" @click="accept(order.id)">接单</button>
        </div>
      </article>
    </section>
  </template>

  <template v-else-if="section === 'preparing'">
    <section class="chip-row">
      <span class="chip-button chip-button--active">备餐中 ({{ merchantStore.preparingOrders.length }})</span>
      <span class="chip-button">待取餐 ({{ groupedPreparing.ready_pickup?.length || 0 }})</span>
      <span class="chip-button">已出餐</span>
    </section>

    <EmptyState v-if="!merchantStore.preparingOrders.length" title="暂无备餐订单" description="接单后的订单会进入这里，支持按状态持续推进。" />

    <section v-else class="phone-card-list">
      <article v-for="(orders, status) in groupedPreparing" :key="status" class="phone-panel">
        <div class="panel-title-row">
          <h3>{{ status }}</h3>
          <span>{{ orders.length }} 单</span>
        </div>

        <div class="phone-card-list">
          <article v-for="order in orders" :key="order.id" class="merchant-order-card merchant-order-card--stacked">
            <div class="merchant-order-card__meta">
              <span>#{{ order.sequenceNo }}</span>
              <StatusBadge :status="order.status" />
            </div>
            <div class="merchant-order-card__body">
              <div>
                <h3>{{ order.contactName }}</h3>
                <p>{{ order.items.map((item) => `${item.name} x${item.quantity}`).join(' / ') }}</p>
              </div>
              <strong>{{ order.items.reduce((sum, item) => sum + item.quantity, 0) }} 份</strong>
            </div>
            <div class="merchant-order-card__actions merchant-order-card__actions--spread">
              <RouterLink class="button-secondary" :to="`/merchant/orders/${order.id}`">详情</RouterLink>
              <button class="button-primary" @click="advance(order.id)">
                {{
                  getNextMerchantAction(order) === 'prepare'
                    ? '开始备餐'
                    : getNextMerchantAction(order) === 'ready_pickup'
                      ? '完成出餐'
                      : getNextMerchantAction(order) === 'delivering'
                        ? '开始配送'
                        : '完成订单'
                }}
              </button>
            </div>
          </article>
        </div>
      </article>
    </section>
  </template>

  <template v-else-if="section === 'stock'">
    <section class="phone-card-list">
      <article v-for="dish in merchantStore.dishes" :key="dish.id" class="stock-row-card">
        <img class="stock-row-card__image" :src="dish.image" :alt="dish.name">
        <div class="stock-row-card__body">
          <div class="stock-row-card__header">
            <div>
              <strong>{{ dish.name }}</strong>
              <p>{{ dish.category }}</p>
            </div>
            <span
              class="status-pill"
              :class="{
                'status-pill--warning': getDishAvailableStock(dish) <= 5,
                'status-pill--danger': dish.status === 'off_shelf',
              }"
            >
              {{ dish.status === 'off_shelf' ? '已下架' : `库存 ${getDishAvailableStock(dish)}` }}
            </span>
          </div>

          <div class="stock-row-card__footer">
            <AppInput
              :model-value="dish.stockTotal"
              label="库存"
              type="number"
              min="0"
              inline
              icon="inventory_2"
              @change="changeStock(dish.id, $event)"
            />
            <button class="button-ghost" @click="toggleDish(dish.id)">
              {{ dish.status === 'off_shelf' ? '重新上架' : '下架' }}
            </button>
          </div>
        </div>
      </article>
    </section>
  </template>

  <template v-else>
    <section class="metric-strip metric-strip--tight">
      <article class="metric-tile">
        <span>待处理退款</span>
        <strong>{{ merchantStore.refundOrders.filter((order) => order.status === 'cancel_requested').length }}</strong>
      </article>
      <article class="metric-tile">
        <span>今日处理单</span>
        <strong>{{ merchantStore.refundOrders.length }}</strong>
      </article>
      <article class="metric-tile">
        <span>退款率</span>
        <strong>1.2%</strong>
      </article>
    </section>

    <EmptyState v-if="!merchantStore.refundOrders.length" title="暂无退款申请" description="备餐中的取消申请和拒单退款会展示在这里。" />

    <section v-else class="phone-card-list">
      <article v-for="order in merchantStore.refundOrders" :key="order.id" class="refund-card">
        <div class="refund-card__header">
          <StatusBadge :status="order.status" />
          <span>订单号：{{ order.sequenceNo }}</span>
        </div>

        <div class="refund-card__item">
          <img :src="order.items[0]?.image" :alt="order.items[0]?.name">
          <div>
            <strong>{{ order.items[0]?.name }}</strong>
            <p>{{ order.refund?.reason || '商家拒单退款' }}</p>
            <span>{{ formatCurrency(order.amounts.refunded || order.amounts.payable) }}</span>
          </div>
        </div>

        <div class="merchant-order-card__actions">
          <button v-if="order.status === 'cancel_requested'" class="button-secondary" @click="rejectRefund(order.id)">拒绝</button>
          <button v-if="order.status === 'cancel_requested'" class="button-primary" @click="approveRefund(order.id)">同意退款</button>
        </div>
      </article>
    </section>
  </template>
</template>
