<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ADMIN_NAV } from '@/constants/domain'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
const route = useRoute()
const router = useRouter()

const currentPath = computed(() => route.path)
const pageTitle = computed(() => {
  if (route.name === 'admin-order-detail') {
    return '订单详情'
  }

  const section = String(route.meta.section || 'dashboard')

  if (section === 'dashboard') {
    return '工作台'
  }

  if (section === 'sessions') {
    return '餐次管理'
  }

  if (section === 'menu') {
    return '菜品管理'
  }

  if (section === 'stock') {
    return '库存管理'
  }

  if (section === 'orders') {
    return '订单中心'
  }

  if (section === 'export') {
    return '补贴配置'
  }

  return '退款与异常'
})

async function logout() {
  appStore.logout()
  await router.replace('/login')
}

function isActive(path: string) {
  if (path === '/admin/dashboard') {
    return currentPath.value === '/admin/dashboard'
  }

  if (path === '/admin/export') {
    return currentPath.value === '/admin/export'
  }

  return currentPath.value.startsWith(path)
}
</script>

<template>
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <div class="admin-sidebar__title">管理后台</div>

      <nav class="admin-nav">
        <RouterLink
          v-for="item in ADMIN_NAV"
          :key="`${item.path}-${item.label}`"
          class="admin-nav__item"
          :class="{ 'admin-nav__item--active': isActive(item.path) }"
          :to="item.path"
        >
          <span class="material-symbols-outlined">
            {{
              item.label.includes('工作') ? 'grid_view'
                : item.label.includes('餐次') ? 'schedule'
                  : item.label.includes('商家') ? 'storefront'
                    : item.label.includes('菜单') ? 'restaurant'
                      : item.label.includes('库存') ? 'inventory_2'
                        : item.label.includes('订单') ? 'receipt_long'
                          : item.label.includes('退款') ? 'error'
                            : item.label.includes('补贴') ? 'sell'
                              : 'settings'
            }}
          </span>
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="admin-profile">
        <div class="screen-avatar">{{ appStore.currentUser?.displayName?.slice(0, 1) || 'A' }}</div>
        <div>
          <div class="admin-profile__name">{{ appStore.currentUser?.displayName }}</div>
          <div class="admin-profile__role">{{ appStore.currentUser?.description }}</div>
        </div>
        <button class="icon-button" type="button" @click="logout">
          <span class="material-symbols-outlined">logout</span>
        </button>
      </div>
    </aside>

    <div class="admin-content-shell">
      <header class="admin-topbar">
        <div class="admin-topbar__lead">
          <span class="admin-topbar__eyebrow">管理后台</span>
        </div>
        <h1 class="admin-topbar__title">{{ pageTitle }}</h1>
        <div class="admin-topbar__actions">
          <button class="icon-button icon-button--soft" type="button" aria-label="搜索">
            <span class="material-symbols-outlined">search</span>
          </button>
          <button class="icon-button icon-button--soft admin-topbar__notify" type="button" aria-label="通知">
            <span class="material-symbols-outlined">notifications</span>
          </button>
          <span class="admin-topbar__divider" aria-hidden="true" />
          <button v-if="route.meta.section === 'menu'" class="admin-topbar__cta" type="button">新增菜品</button>
          <RouterLink v-else-if="route.name === 'admin-order-detail'" class="admin-topbar__cta" to="/admin/orders">返回订单</RouterLink>
        </div>
      </header>

      <main class="admin-content">
        <RouterView />
      </main>
    </div>

    <div v-if="appStore.message" class="screen-toast screen-toast--desktop">
      {{ appStore.message }}
    </div>
  </div>
</template>
