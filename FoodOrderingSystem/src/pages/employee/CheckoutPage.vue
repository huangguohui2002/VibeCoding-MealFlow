<script setup lang="ts">
import { computed, onMounted, reactive, watch } from 'vue'
import { useRouter } from 'vue-router'

import EmptyState from '@/components/common/EmptyState.vue'
import AppInput from '@/components/form/AppInput.vue'
import AppSelect from '@/components/form/AppSelect.vue'
import AppTextarea from '@/components/form/AppTextarea.vue'
import { useAppStore } from '@/stores/app'
import { useEmployeeStore } from '@/stores/employee'
import { formatCurrency } from '@/utils/format'

const router = useRouter()
const appStore = useAppStore()
const employeeStore = useEmployeeStore()

const form = reactive({
  fulfilmentType: 'delivery' as 'pickup' | 'delivery',
  pickupPointId: 'pickup-a',
  contactName: '',
  contactPhone: '',
  remark: '',
})

const deliveryFee = computed(() => (form.fulfilmentType === 'delivery' ? 5 : 0))
const payable = computed(() => employeeStore.cartSummary.itemsTotal + deliveryFee.value - employeeStore.cartSummary.subsidy)
const selectedPoint = computed(() => employeeStore.pickupPoints.find((point) => point.id === form.pickupPointId))
const pickupPointOptions = computed(() =>
  employeeStore.pickupPoints.map((point) => ({
    label: `${point.name} / ${point.address}`,
    value: point.id,
  })),
)

async function loadPage() {
  try {
    await employeeStore.load(appStore.currentEmployeeId)
    form.contactName = employeeStore.employee?.name ?? ''
    form.contactPhone = employeeStore.employee?.phone ?? ''
    form.pickupPointId = employeeStore.pickupPoints[1]?.id ?? employeeStore.pickupPoints[0]?.id ?? 'pickup-a'
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

async function submitOrder() {
  try {
    const order = await employeeStore.createOrder(appStore.currentEmployeeId, {
      fulfilmentType: form.fulfilmentType,
      pickupPointId: form.pickupPointId,
      contactName: form.contactName,
      contactPhone: form.contactPhone,
      remark: form.remark,
    })
    appStore.notify('订单已生成，进入支付环节。')
    await router.push(`/employee/payment/${order.id}`)
  } catch (error) {
    appStore.notify((error as Error).message)
  }
}

onMounted(loadPage)
watch(() => appStore.currentEmployeeId, loadPage)
</script>

<template>
  <EmptyState
    v-if="!employeeStore.cartLines.length"
    title="没有可提交的商品"
    description="购物车为空，或你已经完成当前下单。"
  >
    <RouterLink class="button-primary" to="/employee/menu">返回菜单</RouterLink>
  </EmptyState>

  <template v-else>
    <section class="soft-banner soft-banner--info">
      <div class="soft-banner__icon">
        <span class="material-symbols-outlined">info</span>
      </div>
      <strong>请在 14:59 前完成支付，超时订单将自动取消。</strong>
    </section>

    <section class="phone-panel">
      <div class="segmented-row">
        <button class="segment-button" :class="{ 'segment-button--active': form.fulfilmentType === 'delivery' }" @click="form.fulfilmentType = 'delivery'">
          配送到点
        </button>
        <button class="segment-button" :class="{ 'segment-button--active': form.fulfilmentType === 'pickup' }" @click="form.fulfilmentType = 'pickup'">
          到点自取
        </button>
      </div>
    </section>

    <section class="phone-panel phone-panel--highlight">
      <div class="panel-title-row">
        <h3>取餐点</h3>
        <span class="material-symbols-outlined">place</span>
      </div>
      <strong>{{ selectedPoint?.name }}</strong>
      <p>预计送达时间：{{ employeeStore.session?.pickupWindow }}</p>

      <div class="form-grid">
        <AppSelect
          v-model="form.pickupPointId"
          label="取餐点"
          icon="storefront"
          :options="pickupPointOptions"
        />

        <AppInput
          v-model="form.contactName"
          label="联系人"
          icon="badge"
          placeholder="请输入联系人"
        />

        <AppInput
          v-model="form.contactPhone"
          label="联系电话"
          icon="call"
          inputmode="tel"
          placeholder="请输入联系电话"
        />
      </div>
    </section>

    <section class="phone-panel">
      <div class="panel-title-row">
        <h3>商品明细</h3>
        <span>共 {{ employeeStore.cartSummary.count }} 份</span>
      </div>

      <div class="checkout-line" v-for="item in employeeStore.cartLines" :key="`${item.dishId}-${item.specId}`">
        <div class="checkout-line__left">
          <img :src="item.dish.image" :alt="item.dish.name">
          <div>
            <strong>{{ item.dish.name }}</strong>
            <p>{{ item.spec?.name }} / x{{ item.quantity }}</p>
          </div>
        </div>
        <strong>{{ formatCurrency(item.subtotal) }}</strong>
      </div>

      <div class="summary-table">
        <div class="line-item">
          <span>商品总计</span>
          <strong>{{ formatCurrency(employeeStore.cartSummary.itemsTotal) }}</strong>
        </div>
        <div class="line-item">
          <span>包装及配送费</span>
          <strong>{{ formatCurrency(deliveryFee) }}</strong>
        </div>
        <div class="line-item">
          <span>员工餐补抵扣</span>
          <strong class="line-item__danger">-{{ formatCurrency(employeeStore.cartSummary.subsidy) }}</strong>
        </div>
        <div class="line-item line-item--total">
          <span>合计支付</span>
          <strong>{{ formatCurrency(payable) }}</strong>
        </div>
      </div>
    </section>

    <section class="phone-panel">
      <div class="line-item">
        <span>备注说明</span>
        <span class="line-item__muted">{{ form.remark || '暂无特殊要求' }}</span>
      </div>
      <AppTextarea
        v-model="form.remark"
        label="订单备注"
        icon="edit_note"
        placeholder="例如少盐、不要辣、送至前台等"
      />
    </section>

    <section class="bottom-summary-bar">
      <div>
        <div class="phone-eyebrow">待支付金额</div>
        <strong>{{ formatCurrency(payable) }}</strong>
      </div>
      <button class="button-primary" @click="submitOrder">提交订单</button>
    </section>
  </template>
</template>
