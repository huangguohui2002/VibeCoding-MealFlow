<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import { getDishAvailableStock } from '@/modules/order'
import { useAppStore } from '@/stores/app'
import { useEmployeeStore } from '@/stores/employee'
import { formatCurrency } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const employeeStore = useEmployeeStore()

const quantity = ref(1)
const selectedSpecId = ref('normal')

const dish = computed(() => employeeStore.dishes.find((item) => item.id === String(route.params.dishId)) ?? null)
const selectedSpec = computed(() => dish.value?.specs.find((item) => item.id === selectedSpecId.value) ?? dish.value?.specs[0] ?? null)
const unitPrice = computed(() => (dish.value?.basePrice ?? 0) + (selectedSpec.value?.priceDelta ?? 0))

async function loadPage() {
  try {
    await employeeStore.load(appStore.currentEmployeeId)
    selectedSpecId.value = dish.value?.specs[0]?.id ?? 'normal'
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function submit() {
  if (!dish.value || !selectedSpec.value) {
    return
  }

  try {
    await employeeStore.addToCart(appStore.currentEmployeeId, dish.value.id, selectedSpec.value.id, quantity.value)
    appStore.notify('菜品已加入购物车。')
    await router.push('/employee/cart')
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

onMounted(loadPage)
watch(() => appStore.currentEmployeeId, loadPage)
</script>

<template>
  <EmptyState v-if="!dish" title="菜品不存在" description="该菜品可能已下架或当前餐次不可用。">
    <RouterLink class="button-primary" to="/employee/menu">返回菜单</RouterLink>
  </EmptyState>

  <template v-else>
    <article class="detail-hero-card">
      <img class="detail-hero-card__image" :src="dish.image" :alt="dish.name">
      <div class="detail-hero-card__body">
        <span class="micro-tag">{{ dish.category }}</span>
        <div class="detail-hero-card__title-row">
          <h2>{{ dish.name }}</h2>
          <strong>{{ formatCurrency(unitPrice) }}</strong>
        </div>
        <p>{{ dish.description }}</p>

        <div class="food-card__tags">
          <span v-for="tag in dish.tags" :key="tag" class="micro-tag">{{ tag }}</span>
        </div>
      </div>
    </article>

    <section class="phone-panel">
      <div class="panel-title-row">
        <h3>选择规格</h3>
        <span>必选</span>
      </div>
      <div class="segmented-row">
        <button
          v-for="spec in dish.specs"
          :key="spec.id"
          class="segment-button"
          :class="{ 'segment-button--active': selectedSpecId === spec.id }"
          @click="selectedSpecId = spec.id"
        >
          {{ spec.name }}
        </button>
      </div>
    </section>

    <section class="phone-panel">
      <div class="panel-title-row">
        <h3>点餐数量</h3>
        <span>剩余 {{ getDishAvailableStock(dish) }} 份</span>
      </div>
      <div class="quantity-row">
        <button class="stepper-button" :disabled="quantity <= 1" @click="quantity -= 1">-</button>
        <strong>{{ quantity }}</strong>
        <button class="stepper-button" :disabled="quantity >= getDishAvailableStock(dish)" @click="quantity += 1">+</button>
      </div>
    </section>

    <section class="bottom-summary-bar">
      <RouterLink class="round-action round-action--cart" to="/employee/cart">
        <span class="material-symbols-outlined">shopping_bag</span>
      </RouterLink>
      <button class="button-primary button-primary--wide" :disabled="getDishAvailableStock(dish) <= 0" @click="submit">
        加入购物车
        <span>{{ formatCurrency(unitPrice * quantity) }}</span>
      </button>
    </section>
  </template>
</template>
