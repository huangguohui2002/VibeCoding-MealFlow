<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import AppDateTimePicker from '@/components/form/AppDateTimePicker.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import AppInput from '@/components/form/AppInput.vue'
import AppSelect from '@/components/form/AppSelect.vue'
import AppTextarea from '@/components/form/AppTextarea.vue'
import { getDishAvailableStock } from '@/modules/order'
import { useAdminStore } from '@/stores/admin'
import { useAppStore } from '@/stores/app'
import { formatCurrency, formatDateTime, formatTime } from '@/utils/format'

const route = useRoute()
const appStore = useAppStore()
const adminStore = useAdminStore()

const section = computed(() => String(route.meta.section || 'dashboard'))
const featuredDish = computed(() => adminStore.dishes[0] ?? null)
const sessionForm = reactive({
  isOpen: true,
  cutoffAt: '',
})
const menuTableRef = ref<HTMLElement | null>(null)
const sessionStatusOptions = [
  { label: '开放订餐', value: true },
  { label: '关闭订餐', value: false },
]

function formatPickerDateTime(value?: string) {
  if (!value) {
    return ''
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return [
    date.getFullYear(),
    '-',
    String(date.getMonth() + 1).padStart(2, '0'),
    '-',
    String(date.getDate()).padStart(2, '0'),
    'T',
    String(date.getHours()).padStart(2, '0'),
    ':',
    String(date.getMinutes()).padStart(2, '0'),
    ':',
    String(date.getSeconds()).padStart(2, '0'),
  ].join('')
}

async function loadPage() {
  try {
    await adminStore.load()
    sessionForm.isOpen = adminStore.session?.isOpen ?? true
    sessionForm.cutoffAt = formatPickerDateTime(adminStore.session?.cutoffAt)
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function saveSession() {
  if (!sessionForm.cutoffAt) {
    appStore.notify('请选择截单时间。')
    return
  }

  await adminStore.updateSession(sessionForm.isOpen, new Date(sessionForm.cutoffAt).toISOString())
  appStore.notify('餐次配置已更新。')
}

async function toggleDish(dishId: string) {
  await adminStore.toggleDish(dishId)
  appStore.notify('菜品状态已更新。')
}

async function updateStock(dishId: string, value: string) {
  await adminStore.updateStock(dishId, Number(value))
  appStore.notify('库存已更新。')
}

async function exportOrders() {
  await adminStore.exportOrders()
  appStore.notify('模拟导出已生成。')
}

function viewFeaturedDish() {
  if (!featuredDish.value) {
    return
  }

  menuTableRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  appStore.notify(`已定位到 ${featuredDish.value.name}`)
}

onMounted(loadPage)
watch(() => route.fullPath, loadPage)
</script>

<template>
  <section class="admin-page-head">
    <h1>
      {{
        section === 'dashboard'
          ? '工作台'
          : section === 'sessions'
            ? '餐次管理'
            : section === 'menu'
              ? '菜品管理'
              : section === 'stock'
                ? '库存管理'
                : section === 'orders'
                  ? '订单查询'
                  : section === 'export'
                    ? '补贴配置'
                    : '退款与异常'
      }}
    </h1>
  </section>

  <template v-if="section === 'dashboard'">
    <section class="admin-metric-grid">
      <article class="admin-metric-card">
        <span class="admin-metric-card__icon material-symbols-outlined">calendar_month</span>
        <span class="admin-metric-card__label">活跃餐次</span>
        <strong>04</strong>
        <p>/ 08 总计</p>
      </article>
      <article class="admin-metric-card">
        <span class="admin-metric-card__icon material-symbols-outlined">schedule</span>
        <span class="admin-metric-card__label">截止时间</span>
        <strong>{{ formatTime(adminStore.session?.cutoffAt) }}</strong>
        <p>{{ adminStore.session?.isOpen ? '即时生效' : '已关闭' }}</p>
      </article>
      <article class="admin-metric-card">
        <span class="admin-metric-card__icon material-symbols-outlined">monitoring</span>
        <span class="admin-metric-card__label">总客单量</span>
        <strong>1,200</strong>
        <p>人次 / 日</p>
      </article>
    </section>

    <section class="admin-surface-card admin-surface-card--dashboard">
      <div class="panel-title-row">
        <div>
          <h3>当前午餐监控</h3>
          <span>核心运营指标一览</span>
        </div>
      </div>
      <div class="admin-simple-grid">
        <div class="line-item">
          <span>订单总数</span>
          <strong>{{ adminStore.orders.length }}</strong>
        </div>
        <div class="line-item">
          <span>进行中订单</span>
          <strong>{{ adminStore.orders.filter((order) => !['completed', 'closed', 'refunded'].includes(order.status)).length }}</strong>
        </div>
        <div class="line-item">
          <span>退款单数</span>
          <strong>{{ adminStore.refunds.length }}</strong>
        </div>
        <div class="line-item">
          <span>库存预警</span>
          <strong>{{ adminStore.dishes.filter((dish) => getDishAvailableStock(dish) <= 5).length }}</strong>
        </div>
      </div>
    </section>
  </template>

  <template v-else-if="section === 'sessions'">
    <section class="admin-metric-grid">
      <article class="admin-metric-card">
        <span class="admin-metric-card__icon material-symbols-outlined">lunch_dining</span>
        <span class="admin-metric-card__label">活跃餐次</span>
        <strong>04</strong>
        <p>/ 08 总计</p>
      </article>
      <article class="admin-metric-card">
        <span class="admin-metric-card__icon material-symbols-outlined">alarm</span>
        <span class="admin-metric-card__label">截止时间（今日）</span>
        <strong>{{ formatTime(adminStore.session?.cutoffAt) }}</strong>
        <p>{{ adminStore.session?.isOpen ? '即将截止' : '已关闭' }}</p>
      </article>
      <article class="admin-metric-card">
        <span class="admin-metric-card__icon material-symbols-outlined">groups</span>
        <span class="admin-metric-card__label">总客单量</span>
        <strong>1,200</strong>
        <p>人次 / 日</p>
      </article>
    </section>

    <section class="admin-surface-card admin-surface-card--table">
      <div class="panel-title-row">
        <div>
          <h3>餐次配置</h3>
          <span>沿用参考稿的圆角筛选区和轻量表格风格</span>
        </div>
      </div>
      <div class="admin-filter-row">
        <AppSelect
          v-model="sessionForm.isOpen"
          label="餐次状态"
          icon="event_available"
          inline
          :options="sessionStatusOptions"
        />
        <AppDateTimePicker
          v-model="sessionForm.cutoffAt"
          label="截单时间"
          icon="calendar_month"
          inline
          clearable
        />
        <button class="button-primary" @click="saveSession">保存配置</button>
      </div>

      <table class="admin-table">
        <thead>
          <tr>
            <th>餐次名称</th>
            <th>售卖开始</th>
            <th>截单时间</th>
            <th>取餐窗口</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>标准午餐</td>
            <td>08:00</td>
            <td>{{ formatTime(adminStore.session?.cutoffAt) }}</td>
            <td>{{ adminStore.session?.pickupWindow }}</td>
            <td>
              <span class="status-badge" :class="adminStore.session?.isOpen ? 'status-badge--accent' : 'status-badge--default'">
                {{ adminStore.session?.isOpen ? '生效中' : '已关闭' }}
              </span>
            </td>
            <td>当前配置</td>
          </tr>
        </tbody>
      </table>
      <div class="admin-table-footer">
        <p>显示 1 / 共 1 个餐次</p>
        <div class="admin-pagination">
          <button class="admin-pagination__button" type="button" disabled>
            <span class="material-symbols-outlined">chevron_left</span>
          </button>
          <button class="admin-pagination__button admin-pagination__button--active" type="button">1</button>
          <button class="admin-pagination__button" type="button" disabled>
            <span class="material-symbols-outlined">chevron_right</span>
          </button>
        </div>
      </div>
    </section>
  </template>

  <template v-else-if="section === 'menu'">
    <section class="admin-filter-row admin-filter-row--cards">
      <article class="admin-filter-card admin-filter-card--select">
        <span class="admin-filter-card__label">商家</span>
        <strong class="admin-filter-card__value">全部商家</strong>
        <span class="admin-filter-card__arrow material-symbols-outlined">expand_more</span>
      </article>
      <article class="admin-filter-card admin-filter-card--select">
        <span class="admin-filter-card__label">餐次</span>
        <strong class="admin-filter-card__value">全部餐次</strong>
        <span class="admin-filter-card__arrow material-symbols-outlined">expand_more</span>
      </article>
      <article class="admin-filter-card admin-filter-card--select">
        <span class="admin-filter-card__label">分类</span>
        <strong class="admin-filter-card__value">全部分类</strong>
        <span class="admin-filter-card__arrow material-symbols-outlined">expand_more</span>
      </article>
      <article class="admin-filter-card admin-filter-card--action">
        <button class="admin-filter-icon" type="button" aria-label="筛选">
          <span class="material-symbols-outlined">filter_alt</span>
        </button>
      </article>
    </section>

    <section class="admin-metric-grid">
      <article class="admin-metric-card admin-metric-card--soft">
        <span class="admin-metric-card__icon material-symbols-outlined">restaurant</span>
        <span class="admin-metric-card__label">在售菜品</span>
        <strong>{{ adminStore.dishes.filter((dish) => dish.status === 'available').length }}</strong>
      </article>
      <article class="admin-metric-card admin-metric-card--blue">
        <span class="admin-metric-card__icon material-symbols-outlined">inventory_2</span>
        <span class="admin-metric-card__label">库存预警</span>
        <strong>{{ adminStore.dishes.filter((dish) => getDishAvailableStock(dish) <= 5).length }}</strong>
      </article>
      <article class="admin-metric-card admin-metric-card--wide admin-feature-card">
        <div class="admin-feature-card__body">
          <span class="admin-feature-card__tag">新品速递</span>
          <strong>{{ featuredDish?.name || '暂无新品' }}</strong>
          <p class="admin-feature-card__meta">
            {{ featuredDish ? `${featuredDish.category} / ${formatCurrency(featuredDish.basePrice)}` : '菜品上新后会显示在这里。' }}
          </p>
        </div>
        <button class="admin-feature-card__action" type="button" :disabled="!featuredDish" @click="viewFeaturedDish">
          查看详情
        </button>
      </article>
    </section>

    <section ref="menuTableRef" class="admin-surface-card admin-surface-card--table">
      <table class="admin-table">
        <thead>
          <tr>
            <th>菜品详情</th>
            <th>分类</th>
            <th>价格</th>
            <th>库存状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="dish in adminStore.dishes" :key="dish.id">
            <td class="admin-table__media">
              <img :src="dish.image" :alt="dish.name">
              <div>
                <strong>{{ dish.name }}</strong>
                <p>{{ dish.description }}</p>
              </div>
            </td>
            <td>
              <span class="admin-table__pill">{{ dish.category }}</span>
            </td>
            <td>{{ formatCurrency(dish.basePrice) }}</td>
            <td>
              <span
                class="admin-stock-state"
                :class="{
                  'admin-stock-state--down': dish.status === 'off_shelf',
                  'admin-stock-state--warn': dish.status !== 'off_shelf' && getDishAvailableStock(dish) <= 5,
                }"
              >
                <span class="admin-stock-state__dot" />
                {{ dish.status === 'off_shelf' ? '已下架' : getDishAvailableStock(dish) <= 5 ? `低库存 (${getDishAvailableStock(dish)})` : `充足 (${getDishAvailableStock(dish)})` }}
              </span>
            </td>
            <td>
              <div class="admin-table__actions">
                <button class="admin-icon-action" type="button" aria-label="编辑菜品">
                  <span class="material-symbols-outlined">edit</span>
                </button>
                <button class="admin-icon-action admin-icon-action--danger" type="button" :aria-label="dish.status === 'off_shelf' ? '上架菜品' : '下架菜品'" @click="toggleDish(dish.id)">
                  <span class="material-symbols-outlined">{{ dish.status === 'off_shelf' ? 'arrow_upward' : 'arrow_downward' }}</span>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="admin-table-footer">
        <p>显示 1-{{ Math.min(adminStore.dishes.length, 4) }} / 共 {{ adminStore.dishes.length }} 个菜品</p>
        <div class="admin-pagination">
          <button class="admin-pagination__button" type="button" disabled>
            <span class="material-symbols-outlined">chevron_left</span>
          </button>
          <button class="admin-pagination__button admin-pagination__button--active" type="button">1</button>
          <button class="admin-pagination__button" type="button">2</button>
          <button class="admin-pagination__button" type="button">3</button>
          <button class="admin-pagination__button" type="button">
            <span class="material-symbols-outlined">chevron_right</span>
          </button>
        </div>
      </div>
    </section>
  </template>

  <template v-else-if="section === 'stock'">
    <section class="admin-surface-card admin-surface-card--table">
      <div class="panel-title-row">
        <div>
          <h3>库存盘点</h3>
          <span>统一使用米白底色和圆角输入控件</span>
        </div>
      </div>
      <table class="admin-table admin-table--stock">
        <thead>
          <tr>
            <th>菜品</th>
            <th>总库存</th>
            <th>已售</th>
            <th>锁定</th>
            <th>可售</th>
            <th>更新</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="dish in adminStore.dishes" :key="dish.id">
            <td>{{ dish.name }}</td>
            <td>{{ dish.stockTotal }}</td>
            <td>{{ dish.soldCount }}</td>
            <td>{{ dish.lockedCount }}</td>
            <td>{{ getDishAvailableStock(dish) }}</td>
            <td>
              <AppInput
                class="admin-table__input"
                :model-value="dish.stockTotal"
                type="number"
                min="0"
                icon="inventory"
                @change="updateStock(dish.id, $event)"
              />
            </td>
          </tr>
        </tbody>
      </table>
      <div class="admin-table-footer">
        <p>共 {{ adminStore.dishes.length }} 条库存记录</p>
      </div>
    </section>
  </template>

  <template v-else-if="section === 'orders'">
    <section class="admin-filter-row admin-filter-row--cards">
      <article class="admin-filter-card admin-filter-card--select">
        <span class="admin-filter-card__label">日期范围</span>
        <strong class="admin-filter-card__value">2023-10-01 至 2023-10-31</strong>
        <span class="admin-filter-card__arrow material-symbols-outlined">expand_more</span>
      </article>
      <article class="admin-filter-card admin-filter-card--select">
        <span class="admin-filter-card__label">商家</span>
        <strong class="admin-filter-card__value">全部商家</strong>
        <span class="admin-filter-card__arrow material-symbols-outlined">expand_more</span>
      </article>
      <article class="admin-filter-card admin-filter-card--select">
        <span class="admin-filter-card__label">订单状态</span>
        <strong class="admin-filter-card__value">全部</strong>
        <span class="admin-filter-card__arrow material-symbols-outlined">expand_more</span>
      </article>
    </section>

    <section v-if="adminStore.orders.length" class="admin-surface-card admin-surface-card--table">
      <table class="admin-table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>用户姓名</th>
            <th>实付金额</th>
            <th>状态</th>
            <th>下单时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in adminStore.orders" :key="order.id">
            <td>{{ order.sequenceNo }}</td>
            <td>{{ order.contactName }}</td>
            <td>{{ formatCurrency(order.amounts.payable) }}</td>
            <td><StatusBadge :status="order.status" /></td>
            <td>{{ formatDateTime(order.createdAt) }}</td>
            <td>
              <RouterLink class="button-ghost button-ghost--compact" :to="`/admin/orders/${order.id}`">详情</RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="admin-table-footer">
        <p>显示 1-{{ Math.min(adminStore.orders.length, 6) }} / 共 {{ adminStore.orders.length }} 笔订单</p>
        <div class="admin-pagination">
          <button class="admin-pagination__button" type="button" disabled>
            <span class="material-symbols-outlined">chevron_left</span>
          </button>
          <button class="admin-pagination__button admin-pagination__button--active" type="button">1</button>
          <button class="admin-pagination__button" type="button">2</button>
          <button class="admin-pagination__button" type="button">3</button>
          <button class="admin-pagination__button" type="button">
            <span class="material-symbols-outlined">chevron_right</span>
          </button>
        </div>
      </div>
    </section>
    <EmptyState v-else title="暂无订单" description="先在员工端完成一次下单流程。" />
  </template>

  <template v-else-if="section === 'export'">
    <section class="admin-surface-card admin-surface-card--export">
      <div class="panel-title-row">
        <div>
          <h3>补贴与导出配置</h3>
          <span>生成演示导出文本</span>
        </div>
      </div>
      <div class="admin-simple-grid">
        <div class="line-item">
          <span>员工补贴上限</span>
          <strong>{{ formatCurrency(adminStore.session?.subsidyLimit ?? 0) }}</strong>
        </div>
        <div class="line-item">
          <span>当前导出订单数</span>
          <strong>{{ adminStore.orders.length }}</strong>
        </div>
      </div>
      <button class="button-primary" @click="exportOrders">生成导出内容</button>
      <AppTextarea
        v-model="adminStore.exportText"
        label="导出结果"
        icon="description"
        :rows="10"
        placeholder="点击上方按钮生成模拟导出数据"
      />
    </section>
  </template>

  <template v-else>
    <section v-if="adminStore.refunds.length" class="phone-card-list admin-refund-list">
      <article v-for="order in adminStore.refunds" :key="order.id" class="admin-refund-card">
        <div class="panel-title-row">
          <div>
            <strong>{{ order.sequenceNo }}</strong>
            <p>{{ order.refund?.reason || '自动退款记录' }}</p>
          </div>
          <StatusBadge :status="order.status" />
        </div>
        <div class="line-item">
          <span>退款金额</span>
          <strong>{{ formatCurrency(order.amounts.refunded || order.amounts.payable) }}</strong>
        </div>
        <RouterLink class="button-secondary button-secondary--wide" :to="`/admin/orders/${order.id}`">查看详情</RouterLink>
      </article>
    </section>
    <EmptyState v-else title="暂无退款与异常" description="商家拒单或备餐中取消时，这里会展示退款记录。" />
  </template>
</template>
