import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { findDemoAccount, ROLE_HOME_PATHS } from '@/constants/auth'
import { mockApi } from '@/mock/services'
import type { Role } from '@/types/domain'

const STORAGE_KEY = 'food-ordering-demo-session'

interface AuthSession {
  role: Role
  username: string
  displayName: string
  description: string
  employeeId?: string
}

export const useAppStore = defineStore('app', () => {
  const role = ref<Role>('employee')
  const currentEmployeeId = ref('emp-01')
  const currentUser = ref<AuthSession | null>(null)
  const now = ref(Date.now())
  const message = ref('')
  const initialized = ref(false)
  let timerId = 0

  const nowIso = computed(() => new Date(now.value).toISOString())
  const isAuthenticated = computed(() => currentUser.value !== null)
  const homePath = computed(() => ROLE_HOME_PATHS[role.value])

  function persistSession() {
    if (currentUser.value) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentUser.value))
      return
    }

    window.localStorage.removeItem(STORAGE_KEY)
  }

  function applySession(session: AuthSession) {
    currentUser.value = session
    role.value = session.role
    currentEmployeeId.value = session.employeeId ?? 'emp-01'
    persistSession()
  }

  function restoreSession() {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return
    }

    try {
      const parsed = JSON.parse(raw) as Partial<AuthSession>
      if (!parsed.role || !parsed.username || !parsed.displayName || !parsed.description) {
        window.localStorage.removeItem(STORAGE_KEY)
        return
      }

      applySession({
        role: parsed.role,
        username: parsed.username,
        displayName: parsed.displayName,
        description: parsed.description,
        employeeId: parsed.employeeId,
      })
    } catch {
      window.localStorage.removeItem(STORAGE_KEY)
    }
  }

  function initialize() {
    if (initialized.value) {
      return
    }

    initialized.value = true
    restoreSession()
    timerId = window.setInterval(() => {
      now.value = Date.now()
      if (role.value === 'employee') {
        void mockApi.getEmployeeSnapshot(currentEmployeeId.value).catch(() => undefined)
      }
    }, 1000)
  }

  function login(payload: { role: Role; username: string; password: string }) {
    const account = findDemoAccount(payload.role, payload.username, payload.password)
    if (!account) {
      throw new Error('账号或密码不正确，请使用页面提供的演示账号。')
    }

    applySession({
      role: account.role,
      username: account.username,
      displayName: account.displayName,
      description: account.description,
      employeeId: account.employeeId,
    })
  }

  function logout() {
    currentUser.value = null
    role.value = 'employee'
    currentEmployeeId.value = 'emp-01'
    persistSession()
  }

  function setEmployee(employeeId: string) {
    currentEmployeeId.value = employeeId
    if (currentUser.value?.role === 'employee') {
      currentUser.value = {
        ...currentUser.value,
        employeeId,
      }
      persistSession()
    }
  }

  function notify(next: string) {
    message.value = next
    window.setTimeout(() => {
      if (message.value === next) {
        message.value = ''
      }
    }, 2200)
  }

  return {
    role,
    currentEmployeeId,
    currentUser,
    now,
    nowIso,
    message,
    initialized,
    isAuthenticated,
    homePath,
    initialize,
    login,
    logout,
    setEmployee,
    notify,
  }
})
