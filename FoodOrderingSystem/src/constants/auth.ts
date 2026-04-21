import type { Role } from '@/types/domain'

export interface DemoAccount {
  role: Role
  username: string
  password: string
  displayName: string
  description: string
  employeeId?: string
}

export const ROLE_LABELS: Record<Role, string> = {
  employee: '员工端',
  merchant: '商家端',
  admin: '管理后台',
}

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  employee: '用于员工点餐、支付、查看订单与售后进度。',
  merchant: '用于商家接单、出餐、管理菜品库存与退款申请。',
  admin: '用于运营配置餐次、菜单、库存和订单查询导出。',
}

export const ROLE_HOME_PATHS: Record<Role, string> = {
  employee: '/employee/menu',
  merchant: '/merchant/orders/new',
  admin: '/admin/dashboard',
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'employee',
    username: 'emp001',
    password: 'Lunch@123',
    displayName: '张明',
    description: '产品部员工，用于演示标准点餐与支付流程。',
    employeeId: 'emp-01',
  },
  {
    role: 'employee',
    username: 'emp002',
    password: 'Lunch@123',
    displayName: '李思思',
    description: '研发部员工，用于验证不同员工视角和配送流程。',
    employeeId: 'emp-02',
  },
  {
    role: 'employee',
    username: 'emp003',
    password: 'Lunch@123',
    displayName: '王建国',
    description: '运营部员工，用于体验补贴、退款与历史订单流程。',
    employeeId: 'emp-03',
  },
  {
    role: 'merchant',
    username: 'merchant01',
    password: 'Shop@123',
    displayName: 'OrganicCanteen',
    description: '商家演示账号，可处理新订单、出餐、菜品与退款。',
  },
  {
    role: 'admin',
    username: 'admin01',
    password: 'Admin@123',
    displayName: 'Admin 001',
    description: '后台演示账号，可配置餐次、菜单与订单查询。',
  },
]

export const DEMO_ACCOUNTS_BY_ROLE: Record<Role, DemoAccount[]> = {
  employee: DEMO_ACCOUNTS.filter((account) => account.role === 'employee'),
  merchant: DEMO_ACCOUNTS.filter((account) => account.role === 'merchant'),
  admin: DEMO_ACCOUNTS.filter((account) => account.role === 'admin'),
}

export function findDemoAccount(role: Role, username: string, password: string) {
  return DEMO_ACCOUNTS.find(
    (account) => account.role === role && account.username === username && account.password === password,
  )
}
