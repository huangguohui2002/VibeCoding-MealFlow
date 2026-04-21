<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import EmptyState from '@/components/common/EmptyState.vue'
import { getDishAvailableStock } from '@/modules/order'
import { useAppStore } from '@/stores/app'
import { useEmployeeStore } from '@/stores/employee'
import type { Dish } from '@/types/domain'
import { formatCountdown, formatCurrency } from '@/utils/format'

const ALL_CATEGORY = '全部'

const appStore = useAppStore()
const employeeStore = useEmployeeStore()
const selectedCategory = ref(ALL_CATEGORY)

const categories = computed(() => [
  ALL_CATEGORY,
  ...[...new Set(employeeStore.dishes.map((dish) => dish.category))].filter(Boolean),
])

const filteredDishes = computed(() =>
  selectedCategory.value === ALL_CATEGORY
    ? employeeStore.dishes
    : employeeStore.dishes.filter((dish) => dish.category === selectedCategory.value),
)

const isCutoff = computed(() => {
  const cutoff = employeeStore.session?.cutoffAt
  return cutoff ? new Date(cutoff).getTime() <= appStore.now : false
})

const cartBadgeCount = computed(() => (employeeStore.cartSummary.count > 99 ? '99+' : `${employeeStore.cartSummary.count}`))

async function loadPage() {
  try {
    await employeeStore.load(appStore.currentEmployeeId)
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

function isDishDisabled(dish: Dish) {
  return dish.status !== 'available' || getDishAvailableStock(dish) <= 0
}

function getDishStatusLabel(dish: Dish) {
  if (isDishDisabled(dish)) {
    return dish.status === 'off_shelf' ? '已下架' : '已售罄'
  }

  const stock = getDishAvailableStock(dish)
  return stock <= 3 ? `仅剩${stock}份` : '充足'
}

function getDishStatusClass(dish: Dish) {
  if (isDishDisabled(dish)) {
    return 'menu-dish-card__status--danger'
  }

  return getDishAvailableStock(dish) <= 3 ? 'menu-dish-card__status--warning' : 'menu-dish-card__status--success'
}

async function quickAdd(dishId: string, specId?: string) {
  try {
    await employeeStore.addToCart(appStore.currentEmployeeId, dishId, specId ?? 'normal', 1)
    appStore.notify('已加入购物车')
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

watch(
  categories,
  (nextCategories) => {
    if (!nextCategories.length) {
      selectedCategory.value = ALL_CATEGORY
      return
    }

    if (!nextCategories.includes(selectedCategory.value)) {
      selectedCategory.value = ALL_CATEGORY
    }
  },
  { immediate: true },
)

onMounted(loadPage)
watch(() => appStore.currentEmployeeId, loadPage)
</script>

<template>
  <section class="employee-menu-page">
    <section class="menu-hero">
      <div class="menu-hero__head">
        <div>
          <div class="menu-hero__eyebrow">Current Meal</div>
          <h2>{{ employeeStore.session?.name || '午餐餐次' }}</h2>
        </div>

        <span class="menu-hero__state" :class="{ 'menu-hero__state--muted': isCutoff }">
          {{ isCutoff ? '已截止' : '进行中' }}
        </span>
      </div>

      <div class="menu-hero__stats">
        <article class="menu-hero__stat-card">
          <p>截止倒计时</p>
          <strong>{{ employeeStore.session ? formatCountdown(employeeStore.session.cutoffAt, appStore.now) : '--:--' }}</strong>
        </article>

        <article class="menu-hero__stat-card">
          <p>取餐时间</p>
          <strong>{{ employeeStore.session?.pickupWindow || '--' }}</strong>
        </article>
      </div>

      <div class="menu-hero__glow" aria-hidden="true"></div>
    </section>

    <nav v-if="categories.length" class="menu-category-row" aria-label="菜品分类">
      <button
        v-for="category in categories"
        :key="category"
        class="menu-category-row__button"
        :class="{ 'menu-category-row__button--active': selectedCategory === category }"
        type="button"
        @click="selectedCategory = category"
      >
        {{ category }}
      </button>
    </nav>

    <EmptyState
      v-if="!filteredDishes.length"
      class="menu-empty-state"
      title="当前分类暂无菜品"
      description="可以切换其他分类，或等待商家恢复上架。"
    />

    <section v-else class="menu-dish-list">
      <article
        v-for="dish in filteredDishes"
        :key="dish.id"
        class="menu-dish-card"
        :class="{ 'menu-dish-card--disabled': isDishDisabled(dish) }"
      >
        <div class="menu-dish-card__media">
          <img class="menu-dish-card__image" :src="dish.image" :alt="dish.name">

          <div v-if="isDishDisabled(dish)" class="menu-dish-card__mask">
            <span>{{ dish.status === 'off_shelf' ? '已下架' : '已售罄' }}</span>
          </div>
        </div>

        <div class="menu-dish-card__body">
          <div class="menu-dish-card__title-row">
            <RouterLink :to="`/employee/dish/${dish.id}`" class="menu-dish-card__title">
              {{ dish.name }}
            </RouterLink>

            <span class="menu-dish-card__status" :class="getDishStatusClass(dish)">
              {{ getDishStatusLabel(dish) }}
            </span>
          </div>

          <p class="menu-dish-card__desc">{{ dish.description }}</p>

          <div v-if="dish.tags.length" class="menu-dish-card__tags">
            <span v-for="tag in dish.tags" :key="tag" class="menu-dish-card__tag">{{ tag }}</span>
          </div>

          <div class="menu-dish-card__footer">
            <strong>{{ formatCurrency(dish.basePrice) }}</strong>

            <button
              class="menu-dish-card__add"
              :disabled="isDishDisabled(dish) || isCutoff"
              type="button"
              @click="quickAdd(dish.id, dish.specs[0]?.id)"
            >
              <span class="material-symbols-outlined">{{ isDishDisabled(dish) || isCutoff ? 'block' : 'add' }}</span>
            </button>
          </div>
        </div>
      </article>
    </section>

    <RouterLink class="menu-cart-bar" to="/employee/cart">
      <div class="menu-cart-bar__summary">
        <div class="menu-cart-bar__icon">
          <span class="material-symbols-outlined">shopping_cart</span>
          <span class="menu-cart-bar__badge">{{ cartBadgeCount }}</span>
        </div>

        <div class="menu-cart-bar__price">
          <p>已选金额</p>
          <strong>{{ formatCurrency(employeeStore.cartSummary.payable) }}</strong>
        </div>
      </div>

      <span class="menu-cart-bar__cta">去结算</span>
    </RouterLink>
  </section>
</template>

<style scoped>
.employee-menu-page {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.menu-hero {
  position: relative;
  overflow: hidden;
  padding: 20px;
  border-radius: 26px;
  color: #ffffff;
  background:
    radial-gradient(circle at top right, rgba(255, 255, 255, 0.12), transparent 34%),
    linear-gradient(160deg, #334537 0%, #233228 100%);
  box-shadow: 0 18px 40px rgba(28, 28, 25, 0.12);
}

.menu-hero__head,
.menu-dish-card__title-row,
.menu-dish-card__footer,
.menu-cart-bar,
.menu-cart-bar__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.menu-hero__eyebrow {
  margin-bottom: 8px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.menu-hero h2 {
  margin: 0;
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
  font-size: 1.95rem;
  font-weight: 800;
  line-height: 1.08;
}

.menu-hero__state {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 999px;
  color: #c0d5c2;
  font-size: 0.7rem;
  font-weight: 800;
  background: rgba(255, 255, 255, 0.14);
}

.menu-hero__state--muted {
  color: rgba(255, 255, 255, 0.88);
  background: rgba(255, 255, 255, 0.1);
}

.menu-hero__stats {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 18px;
}

.menu-hero__stat-card {
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.11);
  backdrop-filter: blur(14px);
}

.menu-hero__stat-card p {
  margin: 0 0 8px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 0.68rem;
  font-weight: 700;
}

.menu-hero__stat-card strong {
  display: block;
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
  font-size: 1.52rem;
  font-weight: 800;
  line-height: 1.15;
}

.menu-hero__glow {
  position: absolute;
  right: -52px;
  bottom: -72px;
  width: 184px;
  height: 184px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  filter: blur(12px);
}

.menu-category-row {
  display: flex;
  gap: 12px;
  padding-bottom: 2px;
  overflow-x: auto;
  scrollbar-width: none;
}

.menu-category-row::-webkit-scrollbar {
  display: none;
}

.menu-category-row__button {
  flex-shrink: 0;
  padding: 11px 18px;
  border-radius: 999px;
  color: #54615b;
  font-size: 0.83rem;
  font-weight: 800;
  background: rgba(252, 249, 244, 0.86);
  box-shadow: 0 10px 24px rgba(51, 69, 55, 0.08);
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.menu-category-row__button--active {
  color: #ffffff;
  background: #334537;
}

.menu-category-row__button:active {
  transform: scale(0.98);
}

.menu-dish-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.menu-dish-card {
  overflow: hidden;
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 20px 42px rgba(51, 69, 55, 0.12);
}

.menu-dish-card--disabled {
  background: rgba(255, 255, 255, 0.82);
}

.menu-dish-card__media {
  position: relative;
  aspect-ratio: 1.28;
  overflow: hidden;
  background: #d6ddd2;
}

.menu-dish-card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.menu-dish-card__mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 18px;
  background: linear-gradient(180deg, rgba(35, 50, 40, 0.46), rgba(35, 50, 40, 0.62));
}

.menu-dish-card__mask span {
  padding: 7px 16px;
  border: 1.5px solid rgba(255, 255, 255, 0.8);
  border-radius: 999px;
  color: #ffffff;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.menu-dish-card__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 18px 20px;
}

.menu-dish-card__title {
  display: inline-block;
  min-width: 0;
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
  font-size: 1.14rem;
  font-weight: 800;
  line-height: 1.15;
  color: #334537;
}

.menu-dish-card__status {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 800;
}

.menu-dish-card__status--success {
  color: #4e8d67;
  background: rgba(174, 224, 189, 0.28);
}

.menu-dish-card__status--warning {
  color: #b1641c;
  background: rgba(248, 188, 116, 0.24);
}

.menu-dish-card__status--danger {
  color: #b85146;
  background: rgba(237, 166, 159, 0.22);
}

.menu-dish-card__desc {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: #7b857d;
  font-size: 0.8rem;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.menu-dish-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.menu-dish-card__tag {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  color: #607269;
  font-size: 0.7rem;
  font-weight: 700;
  background: #f2efe9;
}

.menu-dish-card__footer strong {
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
  font-size: 1.82rem;
  font-weight: 800;
  color: #334537;
}

.menu-dish-card__add {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  color: #ffffff;
  background: #334537;
  box-shadow: 0 14px 28px rgba(51, 69, 55, 0.18);
  transition:
    transform 0.2s ease,
    background-color 0.2s ease,
    opacity 0.2s ease;
}

.menu-dish-card__add:active {
  transform: scale(0.94);
}

.menu-dish-card__add:disabled {
  color: #6d746f;
  background: #e4e2db;
  box-shadow: none;
  opacity: 1;
}

.menu-cart-bar {
  position: fixed;
  left: 50%;
  bottom: 78px;
  z-index: 35;
  width: min(366px, calc(100vw - 24px));
  padding: 12px 12px 12px 16px;
  border-radius: 999px;
  color: #ffffff;
  background: #334537;
  box-shadow: 0 20px 40px rgba(28, 28, 25, 0.18);
  transform: translateX(-50%);
}

.menu-cart-bar__icon {
  position: relative;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
}

.menu-cart-bar__icon .material-symbols-outlined {
  font-size: 1.6rem;
}

.menu-cart-bar__badge {
  position: absolute;
  top: -2px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  color: #ffffff;
  font-size: 0.62rem;
  font-weight: 800;
  line-height: 18px;
  text-align: center;
  background: #d95e4f;
}

.menu-cart-bar__price p {
  margin: 0 0 4px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 0.66rem;
  font-weight: 700;
}

.menu-cart-bar__price strong {
  display: block;
  font-family: 'Plus Jakarta Sans', 'Manrope', sans-serif;
  font-size: 1.34rem;
  font-weight: 800;
  line-height: 1;
}

.menu-cart-bar__cta {
  flex-shrink: 0;
  padding: 11px 22px;
  border-radius: 999px;
  color: #334537;
  font-size: 0.82rem;
  font-weight: 800;
  background: #d3e8d5;
}

.menu-empty-state {
  background: rgba(255, 255, 255, 0.88);
}

@media (max-width: 640px) {
  .employee-menu-page {
    gap: 18px;
  }

  .menu-hero {
    padding: 18px;
    border-radius: 24px;
  }

  .menu-hero h2 {
    font-size: 1.72rem;
  }

  .menu-hero__stats {
    gap: 12px;
  }

  .menu-hero__stat-card strong {
    font-size: 1.32rem;
  }

  .menu-dish-card {
    border-radius: 26px;
  }
}
</style>
