<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
const route = useRoute()
const router = useRouter()

const merchantName = computed(() => appStore.currentUser?.displayName ?? 'OrganicCanteen')
const pageTitle = computed(() => {
  const path = route.path
  if (path.includes('/preparing')) return '出餐管理'
  if (path.includes('/menu-stock')) return '菜品管理'
  if (path.includes('/refunds')) return '退款申请'
  if (path.includes('/orders/') && !path.endsWith('/new') && !path.endsWith('/preparing')) return '订单详情'
  return '新订单'
})
const navItems = computed(() => {
  const path = route.path

  return [
    {
      key: 'new',
      to: '/merchant/orders/new',
      icon: 'restaurant',
      label: '新订单',
      isActive: path.includes('/merchant/orders/') && !path.includes('/preparing'),
    },
    {
      key: 'preparing',
      to: '/merchant/orders/preparing',
      icon: 'local_dining',
      label: '出餐',
      isActive: path.includes('/merchant/orders/preparing'),
    },
    {
      key: 'menu-stock',
      to: '/merchant/menu-stock',
      icon: 'inventory_2',
      label: '菜品',
      isActive: path.includes('/merchant/menu-stock'),
    },
    {
      key: 'refunds',
      to: '/merchant/refunds',
      icon: 'currency_exchange',
      label: '退款',
      isActive: path.includes('/merchant/refunds'),
    },
  ]
})

async function logout() {
  appStore.logout()
  await router.replace('/login')
}
</script>

<template>
  <div class="screen-shell screen-shell--merchant">
    <header class="screen-topbar merchant-topbar">
      <div class="screen-brand merchant-topbar__brand">
        <div class="screen-avatar screen-avatar--brand merchant-topbar__avatar">O</div>
        <div class="merchant-topbar__text">
          <div class="screen-brand__name merchant-topbar__name">{{ merchantName }}</div>
          <div class="screen-brand__meta merchant-topbar__meta">{{ pageTitle }}</div>
        </div>
      </div>

      <div class="screen-actions merchant-topbar__actions">
        <button class="icon-button merchant-topbar__action" type="button" @click="logout">
          <span class="material-symbols-outlined">logout</span>
        </button>
      </div>
    </header>

    <main class="screen-main">
      <RouterView />
    </main>

    <nav class="screen-nav screen-nav--merchant merchant-bottom-nav" :style="{ '--merchant-nav-count': navItems.length }">
      <RouterLink
        v-for="item in navItems"
        :key="item.key"
        class="screen-nav__item merchant-bottom-nav__item"
        :class="{ 'merchant-bottom-nav__item--active': item.isActive }"
        :to="item.to"
      >
        <span class="material-symbols-outlined">{{ item.icon }}</span>
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>

    <div v-if="appStore.message" class="screen-toast screen-toast--merchant">
      {{ appStore.message }}
    </div>
  </div>
</template>

<style scoped>
.screen-shell--merchant {
  padding: 0 12px 142px;
  background:
    radial-gradient(circle at top center, rgba(246, 242, 229, 0.92), transparent 26%),
    linear-gradient(180deg, #fcf9f4 0%, #f6f1ea 100%);
}

.merchant-topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  margin: 0 -12px;
  padding: 14px 12px 12px;
  background: rgba(252, 249, 244, 0.82);
  backdrop-filter: blur(20px);
}

.merchant-topbar__brand {
  gap: 10px;
  min-width: 0;
}

.merchant-topbar__avatar {
  width: 28px;
  height: 28px;
  font-size: 0.76rem;
  box-shadow: 0 8px 18px rgba(74, 93, 78, 0.14);
}

.merchant-topbar__text {
  min-width: 0;
}

.merchant-topbar__name {
  overflow: hidden;
  color: #334537;
  font-size: 1rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.merchant-topbar__meta {
  color: #7d8578;
  font-size: 0.72rem;
  font-weight: 700;
}

.merchant-topbar__action {
  width: 36px;
  height: 36px;
  color: #334537;
  background: transparent;
  box-shadow: none;
}

.merchant-topbar__action .material-symbols-outlined {
  font-size: 1.15rem;
}

.screen-main {
  gap: 18px;
}

.merchant-bottom-nav {
  bottom: 0;
  left: 50%;
  display: grid;
  grid-template-columns: repeat(var(--merchant-nav-count), minmax(0, 1fr));
  align-items: end;
  gap: 2px;
  width: min(390px, 100vw);
  padding: 12px 10px 18px;
  border-top-left-radius: 32px;
  border-top-right-radius: 32px;
  background: rgba(252, 249, 244, 0.82);
  backdrop-filter: blur(24px);
  box-shadow: 0 -8px 32px rgba(28, 28, 25, 0.08);
}

.merchant-bottom-nav__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 48px;
  padding: 6px 4px;
  border-radius: 999px;
  color: #4a626d;
  font-size: 0.68rem;
  font-weight: 700;
  opacity: 0.74;
  transition:
    opacity 0.2s ease,
    transform 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease;
}

.merchant-bottom-nav__item:active {
  transform: scale(0.96);
}

.merchant-bottom-nav__item .material-symbols-outlined {
  font-size: 1.25rem;
}

.merchant-bottom-nav__item--active {
  color: #fcf9f4;
  background: #4a5d4e;
  box-shadow: 0 10px 22px rgba(74, 93, 78, 0.18);
  opacity: 1;
}

.screen-toast--merchant {
  top: 72px;
  right: max(16px, calc(50vw - 195px + 12px));
}
</style>
