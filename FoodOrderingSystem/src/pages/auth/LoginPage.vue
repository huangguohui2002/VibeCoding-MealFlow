<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppInput from '@/components/form/AppInput.vue'
import AppSelect from '@/components/form/AppSelect.vue'
import {
  DEMO_ACCOUNTS_BY_ROLE,
  ROLE_DESCRIPTIONS,
  ROLE_HOME_PATHS,
  ROLE_LABELS,
  type DemoAccount,
} from '@/constants/auth'
import { useAppStore } from '@/stores/app'
import type { Role } from '@/types/domain'

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()

const selectedRole = ref<Role>('employee')
const username = ref('')
const password = ref('')
const errorMessage = ref('')
const loginPanelRef = ref<HTMLElement | null>(null)

const currentAccounts = computed(() => DEMO_ACCOUNTS_BY_ROLE[selectedRole.value])

const roleOptions = computed(() =>
  (Object.keys(ROLE_LABELS) as Role[]).map((role) => ({
    label: ROLE_LABELS[role],
    value: role,
  })),
)

async function scrollToLoginPanelIfNeeded() {
  if (typeof window === 'undefined') return

  const isMobileLayout = window.innerWidth <= 1080
  if (!isMobileLayout) return

  await nextTick()

  if (loginPanelRef.value) {
    loginPanelRef.value.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }
}

async function fillAccount(account: DemoAccount) {
  username.value = account.username
  password.value = account.password
  errorMessage.value = ''

  await scrollToLoginPanelIfNeeded()
}

watch(
  selectedRole,
  (role) => {
    const firstAccount = DEMO_ACCOUNTS_BY_ROLE[role][0]
    if (firstAccount) {
      username.value = firstAccount.username
      password.value = firstAccount.password
      errorMessage.value = ''
    }
  },
  { immediate: true },
)

async function handleSubmit() {
  try {
    appStore.login({
      role: selectedRole.value,
      username: username.value.trim(),
      password: password.value.trim(),
    })

    const redirect =
      typeof route.query.redirect === 'string'
        ? route.query.redirect
        : ROLE_HOME_PATHS[selectedRole.value]

    await router.replace(redirect)
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-page__bg"></div>

    <div class="login-shell">
      <div class="login-layout">
        <section class="login-intro">
          <div class="login-badge">Organic Editorial Prototype</div>

          <div class="login-intro__hero">
            <h1>OrganicCanteen 订餐系统</h1>
            <p>
              支持员工端、商家端、管理后台三个角色快速体验，
              登录后自动进入对应业务工作区。
            </p>
          </div>

          <div class="login-role-tabs">
            <button
              v-for="role in Object.keys(ROLE_LABELS)"
              :key="role"
              type="button"
              class="chip-button"
              :class="{ 'chip-button--active': selectedRole === role }"
              @click="selectedRole = role as Role"
            >
              {{ ROLE_LABELS[role as Role] }}
            </button>
          </div>

          <div class="login-tip-card">
            <div class="login-tip-card__title">当前角色说明</div>
            <div class="login-tip-card__text">
              {{ ROLE_DESCRIPTIONS[selectedRole] }}
            </div>
          </div>

          <div class="login-account-section">
            <div class="login-section-title">
              <span>演示账号</span>
              <small>点击即可自动填充并跳转到登录区</small>
            </div>

            <div class="login-account-list">
              <article
                v-for="account in currentAccounts"
                :key="`${account.role}-${account.username}`"
                class="login-account-card"
              >
                <div class="login-account-card__top">
                  <div class="login-account-card__main">
                    <strong>{{ account.displayName }}</strong>
                    <p>{{ account.description }}</p>
                  </div>
                  <button
                    class="button-ghost"
                    type="button"
                    @click="fillAccount(account)"
                  >
                    使用账号
                  </button>
                </div>

                <div class="login-account-card__meta">
                  <span>账号：{{ account.username }}</span>
                  <span>密码：{{ account.password }}</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section ref="loginPanelRef" class="login-panel-wrap">
          <div class="login-panel">
            <div class="login-badge">Sign In</div>

            <div class="login-panel__header">
              <h2>{{ ROLE_LABELS[selectedRole] }}</h2>
              <p>{{ ROLE_DESCRIPTIONS[selectedRole] }}</p>
            </div>

            <form class="login-form" @submit.prevent="handleSubmit">
              <AppSelect
                v-model="selectedRole"
                label="进入身份"
                icon="badge"
                :options="roleOptions"
              />

              <AppInput
                v-model="username"
                label="演示账号"
                type="text"
                icon="person"
                autocomplete="username"
                placeholder="请输入演示账号"
              />

              <AppInput
                v-model="password"
                label="演示密码"
                type="password"
                icon="key"
                autocomplete="current-password"
                placeholder="请输入演示密码"
              />

              <p v-if="errorMessage" class="login-error">
                {{ errorMessage }}
              </p>

              <button class="button-primary button-primary--wide login-submit" type="submit">
                进入 {{ ROLE_LABELS[selectedRole] }}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
:root {
  color-scheme: light;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

.login-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background:
    radial-gradient(circle at top left, rgba(170, 214, 181, 0.22), transparent 32%),
    radial-gradient(circle at bottom right, rgba(230, 198, 153, 0.18), transparent 28%),
    linear-gradient(180deg, #f7f5ee 0%, #f3efe5 100%);
}

.login-page__bg {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(45, 74, 54, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(45, 74, 54, 0.03) 1px, transparent 1px);
  background-size: 24px 24px;
  pointer-events: none;
}

.login-shell {
  position: relative;
  z-index: 1;
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
  padding: 32px 0;
  min-height: 100vh;
  display: flex;
  align-items: center;
}

.login-layout {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(360px, 440px);
  gap: 24px;
  align-items: stretch;
}

.login-intro,
.login-panel {
  border: 1px solid rgba(64, 88, 68, 0.1);
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(14px);
  box-shadow:
    0 24px 70px rgba(51, 63, 43, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

.login-intro {
  border-radius: 32px;
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.login-panel-wrap {
  display: flex;
  align-items: center;
  scroll-margin-top: 16px;
}

.login-panel {
  width: 100%;
  border-radius: 32px;
  padding: 28px;
}

.login-badge {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(66, 105, 74, 0.08);
  color: #48624d;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.login-intro__hero {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.login-intro__hero h1 {
  margin: 0;
  font-size: clamp(28px, 4vw, 48px);
  line-height: 1.08;
  color: #223328;
  letter-spacing: -0.02em;
}

.login-intro__hero p {
  margin: 0;
  max-width: 720px;
  font-size: 16px;
  line-height: 1.75;
  color: #5a685d;
}

.login-role-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.chip-button {
  appearance: none;
  border: 1px solid rgba(72, 98, 77, 0.14);
  background: rgba(255, 255, 255, 0.78);
  color: #4b5b50;
  padding: 11px 16px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease,
    background 0.2s ease,
    color 0.2s ease;
}

.chip-button:hover {
  transform: translateY(-1px);
  border-color: rgba(72, 98, 77, 0.22);
  box-shadow: 0 10px 20px rgba(63, 82, 63, 0.08);
}

.chip-button--active {
  color: #fff;
  border-color: #506a56;
  background: linear-gradient(135deg, #5c775f 0%, #425a47 100%);
  box-shadow: 0 12px 24px rgba(66, 90, 71, 0.22);
}

.login-tip-card {
  padding: 18px 20px;
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(245, 243, 235, 0.92), rgba(250, 248, 241, 0.8));
  border: 1px solid rgba(91, 112, 94, 0.1);
}

.login-tip-card__title {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 700;
  color: #637267;
  letter-spacing: 0.04em;
}

.login-tip-card__text {
  font-size: 15px;
  line-height: 1.75;
  color: #39483d;
}

.login-account-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
}

.login-section-title {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.login-section-title span {
  font-size: 18px;
  font-weight: 800;
  color: #27372c;
}

.login-section-title small {
  font-size: 13px;
  color: #79867b;
}

.login-account-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

.login-account-card {
  padding: 18px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.86);
  border: 1px solid rgba(76, 100, 81, 0.1);
  box-shadow: 0 10px 24px rgba(48, 62, 52, 0.05);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.login-account-card:hover {
  transform: translateY(-2px);
  border-color: rgba(76, 100, 81, 0.18);
  box-shadow: 0 18px 30px rgba(48, 62, 52, 0.08);
}

.login-account-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.login-account-card__main {
  min-width: 0;
}

.login-account-card__main strong {
  display: block;
  font-size: 16px;
  color: #27372c;
  margin-bottom: 6px;
}

.login-account-card__main p {
  margin: 0;
  font-size: 14px;
  line-height: 1.65;
  color: #657367;
}

.login-account-card__meta {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.login-account-card__meta span {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 7px 12px;
  border-radius: 999px;
  background: #f4f1e8;
  color: #516055;
  font-size: 13px;
  line-height: 1.3;
  word-break: break-all;
}

.button-ghost {
  flex-shrink: 0;
  height: 40px;
  padding: 0 14px;
  border: 1px solid rgba(77, 101, 82, 0.16);
  border-radius: 999px;
  background: #fff;
  color: #425548;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.button-ghost:hover {
  transform: translateY(-1px);
  background: #fbfaf6;
  box-shadow: 0 10px 18px rgba(55, 69, 58, 0.08);
}

.login-panel__header {
  margin-top: 18px;
  margin-bottom: 24px;
}

.login-panel__header h2 {
  margin: 0;
  font-size: 30px;
  line-height: 1.2;
  color: #223328;
}

.login-panel__header p {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.75;
  color: #69766c;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.login-error {
  margin: -4px 0 0;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(213, 77, 77, 0.08);
  border: 1px solid rgba(213, 77, 77, 0.14);
  color: #b33d3d;
  font-size: 14px;
  line-height: 1.6;
}

.login-submit {
  margin-top: 4px;
  min-height: 48px;
}

.button-primary--wide {
  width: 100%;
}

@media (max-width: 1080px) {
  .login-layout {
    grid-template-columns: 1fr;
  }

  .login-panel-wrap {
    align-items: stretch;
  }

  .login-panel {
    max-width: none;
  }
}

@media (max-width: 768px) {
  .login-shell {
    width: min(100% - 24px, 100%);
    padding: 16px 0 24px;
    align-items: stretch;
  }

  .login-layout {
    gap: 16px;
  }

  .login-intro,
  .login-panel {
    border-radius: 24px;
    padding: 20px;
  }

  .login-intro {
    gap: 18px;
  }

  .login-intro__hero h1 {
    font-size: 28px;
    line-height: 1.15;
  }

  .login-intro__hero p {
    font-size: 14px;
    line-height: 1.7;
  }

  .login-role-tabs {
    gap: 10px;
  }

  .chip-button {
    flex: 1 1 calc(50% - 10px);
    justify-content: center;
    min-width: 0;
    text-align: center;
    padding: 12px 14px;
  }

  .login-section-title {
    align-items: flex-start;
    flex-direction: column;
    gap: 4px;
  }

  .login-account-card {
    padding: 16px;
    border-radius: 18px;
  }

  .login-account-card__top {
    flex-direction: column;
    align-items: stretch;
  }

  .button-ghost {
    width: 100%;
  }

  .login-panel__header {
    margin-top: 16px;
    margin-bottom: 20px;
  }

  .login-panel__header h2 {
    font-size: 24px;
  }
}

@media (max-width: 480px) {
  .login-shell {
    width: calc(100% - 16px);
    padding: 12px 0 20px;
  }

  .login-intro,
  .login-panel {
    padding: 16px;
    border-radius: 20px;
  }

  .login-badge {
    font-size: 11px;
    padding: 5px 10px;
  }

  .chip-button {
    flex: 1 1 100%;
    font-size: 14px;
  }

  .login-account-card__meta {
    flex-direction: column;
    align-items: stretch;
  }

  .login-account-card__meta span {
    width: 100%;
    border-radius: 12px;
  }

  .login-panel__header h2 {
    font-size: 22px;
  }
}
</style>