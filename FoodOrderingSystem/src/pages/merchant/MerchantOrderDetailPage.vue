<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import { getNextMerchantAction } from '@/modules/order'
import { useAppStore } from '@/stores/app'
import { useMerchantStore } from '@/stores/merchant'
import { formatCurrency, formatDateTime } from '@/utils/format'

const route = useRoute()
const appStore = useAppStore()
const merchantStore = useMerchantStore()
const order = computed(() => merchantStore.currentOrder)

const orderItemCount = computed(() => order.value?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0)
const fulfilmentLabel = computed(() => (order.value?.fulfilmentType === 'pickup' ? '到点自取' : '配送到点'))
const nextActionLabel = computed(() => {
  if (!order.value) {
    return ''
  }

  switch (getNextMerchantAction(order.value)) {
    case 'prepare':
      return '开始备餐'
    case 'ready_pickup':
      return '完成出餐'
    case 'delivering':
      return '开始配送'
    case 'complete':
      return '完成订单'
    default:
      return ''
  }
})

async function loadPage() {
  try {
    await merchantStore.loadOrder(String(route.params.orderId))
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function accept() {
  if (!order.value) {
    return
  }
  await merchantStore.accept(order.value.id)
  await loadPage()
}

async function reject() {
  if (!order.value) {
    return
  }
  await merchantStore.reject(order.value.id, '当前出餐能力不足，已自动退款。')
  await loadPage()
}

async function advance() {
  if (!order.value) {
    return
  }
  await merchantStore.advance(order.value.id)
  await loadPage()
}

onMounted(loadPage)
watch(() => route.params.orderId, loadPage)
</script>

<template>
  <EmptyState v-if="!order" title="订单不存在" description="订单可能已被清空或演示数据已重置。">
    <RouterLink class="button-primary" to="/merchant/orders/new">返回订单列表</RouterLink>
  </EmptyState>

  <div v-else class="merchant-detail-page">
    <section class="merchant-detail-hero">
      <div class="merchant-detail-hero__copy">
        <p class="merchant-detail-hero__eyebrow">订单详情</p>
        <h1>{{ order.status === 'paid_pending_accept' ? '待处理订单' : '订单进度' }}</h1>
        <p class="merchant-detail-hero__subtitle">
          {{ order.contactName }} · {{ formatDateTime(order.createdAt) }} · {{ fulfilmentLabel }}
        </p>
      </div>
      <StatusBadge :status="order.status" />
    </section>

    <section class="merchant-detail-stats">
      <article class="merchant-stat-card merchant-stat-card--primary">
        <div class="merchant-stat-card__copy">
          <span>订单金额</span>
          <strong>{{ formatCurrency(order.amounts.payable) }}</strong>
        </div>
        <span class="material-symbols-outlined">receipt_long</span>
      </article>

      <article class="merchant-stat-card">
        <div class="merchant-stat-card__copy">
          <span>商品件数</span>
          <strong>{{ orderItemCount }}</strong>
        </div>
        <span class="material-symbols-outlined">restaurant</span>
      </article>

      <article class="merchant-stat-card merchant-stat-card--danger">
        <div class="merchant-stat-card__copy">
          <span>{{ order.fulfilmentType === 'pickup' ? '取餐方式' : '配送方式' }}</span>
          <strong>{{ fulfilmentLabel }}</strong>
        </div>
        <span class="material-symbols-outlined">
          {{ order.fulfilmentType === 'pickup' ? 'storefront' : 'local_shipping' }}
        </span>
      </article>
    </section>

    <section class="merchant-detail-card merchant-detail-card--order">
      <div class="merchant-detail-card__header">
        <div class="merchant-detail-card__meta">
          <span class="merchant-order-code">#{{ order.sequenceNo }}</span>
          <span class="merchant-order-time">
            <span class="material-symbols-outlined">schedule</span>
            {{ formatDateTime(order.updatedAt) }}
          </span>
        </div>
        <StatusBadge :status="order.status" />
      </div>

      <div class="merchant-detail-card__summary">
        <div>
          <h2>{{ order.contactName }}</h2>
          <p>{{ order.contactPhone }}</p>
        </div>

        <div class="merchant-detail-card__amount">
          <span>实付金额</span>
          <strong>{{ formatCurrency(order.amounts.payable) }}</strong>
        </div>
      </div>

      <div class="merchant-detail-chip-list">
        <span class="merchant-detail-chip">{{ fulfilmentLabel }}</span>
        <span class="merchant-detail-chip">{{ order.pickupPointId }}</span>
        <span
          v-for="item in order.items.slice(0, 2)"
          :key="`${item.dishId}-${item.specId}-preview`"
          class="merchant-detail-chip"
        >
          {{ item.name }}
        </span>
        <span v-if="order.items.length > 2" class="merchant-detail-chip">+{{ order.items.length - 2 }}</span>
      </div>
    </section>

    <section class="merchant-detail-card">
      <div class="merchant-detail-section-head">
        <h3>商品明细</h3>
        <span>{{ order.items.length }} 款商品</span>
      </div>

      <div class="merchant-line-list">
        <div v-for="item in order.items" :key="`${item.dishId}-${item.specId}`" class="merchant-line-item">
          <div class="merchant-line-item__left">
            <img :src="item.image" :alt="item.name">
            <div>
              <strong>{{ item.name }}</strong>
              <p>{{ item.specName }} x{{ item.quantity }}</p>
            </div>
          </div>
          <strong class="merchant-line-item__amount">{{ formatCurrency(item.subtotal) }}</strong>
        </div>
      </div>

      <div class="merchant-amount-panel">
        <div class="merchant-amount-row">
          <span>商品小计</span>
          <strong>{{ formatCurrency(order.amounts.itemsTotal) }}</strong>
        </div>
        <div class="merchant-amount-row">
          <span>配送费用</span>
          <strong>{{ formatCurrency(order.amounts.deliveryFee) }}</strong>
        </div>
        <div class="merchant-amount-row">
          <span>平台补贴</span>
          <strong class="merchant-amount-row__danger">-{{ formatCurrency(order.amounts.subsidy) }}</strong>
        </div>
        <div class="merchant-amount-row merchant-amount-row--total">
          <span>应收金额</span>
          <strong>{{ formatCurrency(order.amounts.payable) }}</strong>
        </div>
      </div>
    </section>

    <section class="merchant-detail-grid">
      <article class="merchant-detail-card merchant-detail-card--mini">
        <div class="merchant-detail-section-head merchant-detail-section-head--compact">
          <h3>联系信息</h3>
          <span class="material-symbols-outlined">call</span>
        </div>
        <div class="merchant-info-stack">
          <div class="merchant-info-row">
            <span>联系人</span>
            <strong>{{ order.contactName }}</strong>
          </div>
          <div class="merchant-info-row">
            <span>联系电话</span>
            <strong>{{ order.contactPhone }}</strong>
          </div>
          <div class="merchant-info-row">
            <span>取餐点位</span>
            <strong>{{ order.pickupPointId }}</strong>
          </div>
        </div>
      </article>

      <article class="merchant-detail-card merchant-detail-card--mini">
        <div class="merchant-detail-section-head merchant-detail-section-head--compact">
          <h3>备注信息</h3>
          <span class="material-symbols-outlined">edit_note</span>
        </div>
        <p class="merchant-remark">
          {{ order.remark || '暂无备注，请按标准流程完成备餐与交付。' }}
        </p>
      </article>
    </section>

    <section class="merchant-detail-card">
      <div class="merchant-detail-section-head">
        <h3>订单时间线</h3>
        <span>{{ order.timeline.length }} 条记录</span>
      </div>

      <div class="merchant-timeline">
        <div v-for="event in order.timeline" :key="event.id" class="merchant-timeline__item">
          <div class="merchant-timeline__dot" />
          <div class="merchant-timeline__content">
            <strong>{{ event.label }}</strong>
            <p>{{ event.description }}</p>
            <span>{{ formatDateTime(event.at) }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="merchant-detail-actions">
      <button v-if="order.status === 'paid_pending_accept'" class="merchant-action-button merchant-action-button--ghost" @click="reject">
        拒单
      </button>
      <button v-if="order.status === 'paid_pending_accept'" class="merchant-action-button merchant-action-button--primary" @click="accept">
        接单
      </button>
      <button v-if="nextActionLabel" class="merchant-action-button merchant-action-button--primary merchant-action-button--wide" @click="advance">
        {{ nextActionLabel }}
      </button>
    </section>
  </div>
</template>

<style scoped>
.merchant-detail-page {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-bottom: 158px;
}

.merchant-detail-page::before {
  position: absolute;
  inset: -10px 0 auto;
  height: 220px;
  pointer-events: none;
  content: '';
  background:
    radial-gradient(circle at 16% 20%, rgba(255, 255, 255, 0.88), transparent 32%),
    radial-gradient(circle at 82% 0%, rgba(215, 228, 214, 0.5), transparent 34%);
  opacity: 0.9;
}

.merchant-detail-page > * {
  position: relative;
  z-index: 1;
}

.merchant-detail-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.merchant-detail-hero__copy {
  min-width: 0;
}

.merchant-detail-hero__eyebrow {
  margin: 0 0 6px;
  color: #7d8578;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.merchant-detail-hero h1,
.merchant-detail-card h2,
.merchant-detail-section-head h3,
.merchant-line-item strong,
.merchant-info-row strong,
.merchant-timeline__content strong {
  margin: 0;
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
}

.merchant-detail-hero h1 {
  color: #334537;
  font-size: clamp(2rem, 7vw, 2.55rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.04;
}

.merchant-detail-hero__subtitle {
  margin: 10px 0 0;
  color: #6d786d;
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1.5;
}

.merchant-detail-stats {
  display: grid;
  gap: 12px;
}

.merchant-stat-card,
.merchant-detail-card,
.merchant-detail-actions {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(250, 247, 242, 0.96), rgba(244, 239, 231, 0.94));
  box-shadow: 0 16px 40px rgba(45, 54, 40, 0.08);
}

.merchant-stat-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 104px;
  padding: 18px 20px;
}

.merchant-stat-card__copy {
  min-width: 0;
}

.merchant-stat-card__copy span,
.merchant-detail-section-head span,
.merchant-order-time,
.merchant-amount-row span,
.merchant-info-row span,
.merchant-timeline__content span {
  color: #7a8478;
  font-size: 0.82rem;
  font-weight: 700;
}

.merchant-stat-card__copy strong {
  display: block;
  margin-top: 4px;
  color: #344735;
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
  font-size: clamp(2rem, 7vw, 2.4rem);
  font-weight: 800;
  line-height: 1;
}

.merchant-stat-card > .material-symbols-outlined {
  font-size: 4.35rem;
  opacity: 0.12;
}

.merchant-stat-card--primary {
  color: #edf3ec;
  background:
    radial-gradient(circle at 82% 18%, rgba(189, 206, 188, 0.16), transparent 28%),
    linear-gradient(180deg, #556958 0%, #435646 100%);
}

.merchant-stat-card--primary .merchant-stat-card__copy span,
.merchant-stat-card--primary .merchant-stat-card__copy strong,
.merchant-stat-card--primary > .material-symbols-outlined {
  color: #edf3ec;
}

.merchant-stat-card--primary > .material-symbols-outlined {
  opacity: 0.12;
}

.merchant-stat-card--danger {
  background:
    radial-gradient(circle at 85% 16%, rgba(255, 255, 255, 0.3), transparent 30%),
    linear-gradient(180deg, #f8d8d5 0%, #f3c8c4 100%);
}

.merchant-stat-card--danger .merchant-stat-card__copy span,
.merchant-stat-card--danger .merchant-stat-card__copy strong,
.merchant-stat-card--danger > .material-symbols-outlined {
  color: #bf352d;
}

.merchant-detail-card {
  padding: 20px;
}

.merchant-detail-card__header,
.merchant-detail-card__summary,
.merchant-detail-section-head,
.merchant-info-row,
.merchant-amount-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.merchant-detail-card__header {
  margin-bottom: 18px;
}

.merchant-detail-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.merchant-order-code,
.merchant-detail-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 0.73rem;
  font-weight: 800;
}

.merchant-order-code {
  color: #526654;
  background: rgba(74, 93, 78, 0.1);
}

.merchant-order-time {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.merchant-order-time .material-symbols-outlined {
  font-size: 1rem;
  color: #db5d4c;
}

.merchant-detail-card__summary {
  align-items: flex-end;
}

.merchant-detail-card__summary h2 {
  color: #223522;
  font-size: clamp(1.85rem, 6vw, 2.35rem);
  font-weight: 800;
  letter-spacing: -0.04em;
}

.merchant-detail-card__summary p,
.merchant-line-item__left p,
.merchant-remark,
.merchant-timeline__content p {
  margin: 6px 0 0;
  color: #7a8478;
  line-height: 1.55;
}

.merchant-detail-card__amount {
  text-align: right;
}

.merchant-detail-card__amount span {
  display: block;
  color: #90988f;
  font-size: 0.78rem;
  font-weight: 700;
}

.merchant-detail-card__amount strong {
  display: block;
  margin-top: 4px;
  color: #334537;
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
  font-size: clamp(2rem, 6.6vw, 2.55rem);
  font-weight: 800;
  line-height: 1;
}

.merchant-detail-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

.merchant-detail-chip {
  color: #6b766b;
  background: rgba(229, 226, 221, 0.7);
}

.merchant-detail-section-head {
  margin-bottom: 16px;
}

.merchant-detail-section-head--compact span.material-symbols-outlined {
  color: #6e7c73;
  font-size: 1.15rem;
}

.merchant-line-list,
.merchant-info-stack,
.merchant-timeline {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.merchant-line-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(51, 69, 55, 0.08);
}

.merchant-line-item:first-child {
  padding-top: 0;
}

.merchant-line-item:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.merchant-line-item__left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1;
}

.merchant-line-item__left img {
  flex: 0 0 76px;
  width: 76px;
  height: 76px;
  border-radius: 22px;
  object-fit: cover;
}

.merchant-line-item__left div {
  min-width: 0;
  flex: 1;
}

.merchant-line-item__amount {
  flex-shrink: 0;
  color: #334537;
  font-size: 1.05rem;
}

.merchant-amount-panel {
  margin-top: 18px;
  padding: 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.5);
}

.merchant-amount-panel,
.merchant-info-stack {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.merchant-amount-row + .merchant-amount-row,
.merchant-info-row + .merchant-info-row {
  margin-top: 12px;
}

.merchant-amount-row strong,
.merchant-info-row strong {
  color: #334537;
  font-size: 0.96rem;
  font-weight: 800;
}

.merchant-amount-row__danger {
  color: #cc4e46;
}

.merchant-amount-row--total {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid rgba(51, 69, 55, 0.08);
}

.merchant-amount-row--total strong {
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
  font-size: 1.55rem;
}

.merchant-detail-grid {
  display: grid;
  gap: 14px;
}

.merchant-detail-card--mini {
  min-height: 100%;
}

.merchant-remark {
  min-height: 72px;
}

.merchant-timeline__item {
  display: flex;
  gap: 12px;
}

.merchant-timeline__dot {
  position: relative;
  flex: 0 0 12px;
  width: 12px;
  height: 12px;
  margin-top: 6px;
  border-radius: 999px;
  background: #4a5d4e;
  box-shadow: 0 0 0 6px rgba(74, 93, 78, 0.12);
}

.merchant-timeline__item:not(:last-child) .merchant-timeline__dot::after {
  position: absolute;
  top: 100%;
  left: 50%;
  width: 2px;
  height: calc(100% + 18px);
  content: '';
  background: rgba(74, 93, 78, 0.18);
  transform: translateX(-50%);
}

.merchant-timeline__content {
  flex: 1;
  padding-bottom: 16px;
}

.merchant-timeline__item:last-child .merchant-timeline__content {
  padding-bottom: 0;
}

.merchant-detail-actions {
  position: sticky;
  bottom: 108px;
  z-index: 8;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(252, 249, 244, 0.88);
  backdrop-filter: blur(22px);
}

.merchant-action-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 22px;
  border-radius: 999px;
  font-size: 0.92rem;
  font-weight: 800;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease,
    color 0.18s ease;
}

.merchant-action-button:active {
  transform: scale(0.96);
}

.merchant-action-button--ghost {
  flex: 1;
  color: #6b766b;
  background: #eef0eb;
}

.merchant-action-button--primary {
  flex: 1;
  color: #fcf9f4;
  background: #4a5d4e;
  box-shadow: 0 10px 22px rgba(74, 93, 78, 0.2);
}

.merchant-action-button--wide {
  width: 100%;
}

:deep(.status-badge) {
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 800;
  color: #3b5140;
  background: rgba(63, 89, 68, 0.08);
}

:deep(.status-badge--accent) {
  color: #335f41;
  background: rgba(76, 142, 92, 0.16);
}

:deep(.status-badge--warning) {
  color: #9b5a1f;
  background: rgba(246, 160, 77, 0.18);
}

:deep(.status-badge--danger) {
  color: #bb3f37;
  background: rgba(219, 93, 76, 0.14);
}

@media (min-width: 768px) {
  .merchant-detail-stats,
  .merchant-detail-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .merchant-detail-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .merchant-detail-card__summary {
    flex-direction: column;
    align-items: flex-start;
  }

  .merchant-detail-card__amount {
    width: 100%;
    text-align: left;
  }

  .merchant-detail-actions {
    bottom: 102px;
  }

  .merchant-action-button {
    min-height: 44px;
    padding-inline: 18px;
  }
}
</style>
