<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, watch, type ComponentPublicInstance } from 'vue'

import FormField from './FormField.vue'

defineOptions({
  inheritAttrs: false,
})

interface CalendarCell {
  key: string
  label: number
  date: Date
  inCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
}

const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日']

const props = withDefaults(
  defineProps<{
    modelValue?: string | null
    label?: string
    hint?: string
    message?: string
    placeholder?: string
    required?: boolean
    inline?: boolean
    icon?: string
    clearable?: boolean
  }>(),
  {
    modelValue: '',
    label: '',
    hint: '',
    message: '',
    placeholder: '',
    required: false,
    inline: false,
    icon: '',
    clearable: false,
  },
)

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
  (event: 'change', value: string): void
}>()

const attrs = useAttrs()
const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const hourRefs = ref<Array<HTMLButtonElement | null>>([])
const minuteRefs = ref<Array<HTMLButtonElement | null>>([])
const secondRefs = ref<Array<HTMLButtonElement | null>>([])
const isOpen = ref(false)
const draft = ref(createCurrentDate())
const viewYear = ref(draft.value.getFullYear())
const viewMonth = ref(draft.value.getMonth())
const panelStyle = ref<Record<string, string>>({})

const isDisabled = computed(() => attrs.disabled === '' || attrs.disabled === true || attrs.disabled === 'true')
const monthLabel = computed(() => `${viewYear.value}年 ${String(viewMonth.value + 1).padStart(2, '0')}月`)
const displayLabel = computed(() => {
  if (!props.modelValue) {
    return props.placeholder || ''
  }

  return formatDisplayDateTime(props.modelValue)
})
const draftDisplayLabel = computed(() => formatDisplayDateTime(formatLocalDateTime(draft.value)))
const selectedHour = computed(() => draft.value.getHours())
const selectedMinute = computed(() => draft.value.getMinutes())
const selectedSecond = computed(() => draft.value.getSeconds())
const hourOptions = computed(() => Array.from({ length: 24 }, (_, index) => index))
const minuteOptions = computed(() => Array.from({ length: 60 }, (_, index) => index))
const secondOptions = computed(() => Array.from({ length: 60 }, (_, index) => index))
const calendarCells = computed<CalendarCell[]>(() => {
  const today = roundToDay(new Date())
  const selectedDate = roundToDay(draft.value)
  const firstDay = new Date(viewYear.value, viewMonth.value, 1)
  const offset = (firstDay.getDay() + 6) % 7
  const gridStart = new Date(firstDay)
  gridStart.setDate(firstDay.getDate() - offset)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart)
    date.setDate(gridStart.getDate() + index)

    return {
      key: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
      label: date.getDate(),
      date,
      inCurrentMonth: date.getMonth() === viewMonth.value,
      isToday: isSameDate(date, today),
      isSelected: isSameDate(date, selectedDate),
    }
  })
})

watch(
  () => props.modelValue,
  (value) => {
    const parsed = parseLocalDateTime(value)
    if (!parsed) {
      return
    }

    draft.value = parsed
    if (!isOpen.value) {
      viewYear.value = parsed.getFullYear()
      viewMonth.value = parsed.getMonth()
    }
  },
  { immediate: true },
)

function createCurrentDate() {
  const now = new Date()
  now.setMilliseconds(0)
  return now
}

function roundToDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function parseLocalDateTime(value?: string | null) {
  if (!value) {
    return null
  }

  const matched = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!matched) {
    return null
  }

  const [, year, month, day, hour, minute, second = '00'] = matched
  return new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second), 0)
}

function formatLocalDateTime(date: Date) {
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

function formatDisplayDateTime(value: string) {
  const parsed = parseLocalDateTime(value)
  if (!parsed) {
    return value
  }

  return [
    parsed.getFullYear(),
    '-',
    String(parsed.getMonth() + 1).padStart(2, '0'),
    '-',
    String(parsed.getDate()).padStart(2, '0'),
    ' ',
    String(parsed.getHours()).padStart(2, '0'),
    ':',
    String(parsed.getMinutes()).padStart(2, '0'),
    ':',
    String(parsed.getSeconds()).padStart(2, '0'),
  ].join('')
}

function isSameDate(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  )
}

function syncDraftToCurrentValue() {
  const parsed = parseLocalDateTime(props.modelValue) ?? createCurrentDate()
  draft.value = parsed
  viewYear.value = parsed.getFullYear()
  viewMonth.value = parsed.getMonth()
}

function updateDraft(nextDate: Date) {
  const nextValue = new Date(nextDate)
  nextValue.setMilliseconds(0)
  draft.value = nextValue
}

function updatePanelPosition() {
  if (!isOpen.value || !rootRef.value || !panelRef.value) {
    return
  }

  const rect = rootRef.value.getBoundingClientRect()
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const sidePadding = viewportWidth <= 640 ? 12 : 20
  const verticalPadding = 16
  const gap = 10
  const preferredWidth = Math.min(520, viewportWidth - sidePadding * 2)
  const measuredWidth = panelRef.value.offsetWidth || preferredWidth
  const measuredHeight = panelRef.value.offsetHeight || 0
  const width = Math.min(Math.max(rect.width, measuredWidth), viewportWidth - sidePadding * 2)
  const left = Math.min(Math.max(rect.left, sidePadding), viewportWidth - width - sidePadding)
  const spaceBelow = Math.max(0, viewportHeight - rect.bottom - gap - verticalPadding)
  const spaceAbove = Math.max(0, rect.top - gap - verticalPadding)
  const placeBelow = spaceBelow >= measuredHeight || spaceBelow >= spaceAbove
  const availableHeight = Math.max(220, Math.min(viewportHeight - verticalPadding * 2, placeBelow ? spaceBelow : spaceAbove))
  const visibleHeight = measuredHeight > 0 ? Math.min(measuredHeight, availableHeight) : availableHeight
  const top = placeBelow
    ? Math.min(rect.bottom + gap, viewportHeight - verticalPadding - visibleHeight)
    : Math.max(verticalPadding, rect.top - gap - visibleHeight)

  panelStyle.value = {
    position: 'fixed',
    top: `${top}px`,
    left: `${left}px`,
    width: `${width}px`,
    maxHeight: `${availableHeight}px`,
    overflowY: 'auto',
    transform: 'none',
  }
}

function openPicker() {
  if (isDisabled.value) {
    return
  }

  syncDraftToCurrentValue()
  isOpen.value = true
  nextTick(() => {
    updatePanelPosition()
    scrollTimeColumns()
  })
}

function closePicker({ restoreFocus = false } = {}) {
  isOpen.value = false

  if (restoreFocus) {
    nextTick(() => triggerRef.value?.focus())
  }
}

function togglePicker() {
  if (isOpen.value) {
    closePicker()
    return
  }

  openPicker()
}

function goToYear(offset: number) {
  const nextView = new Date(viewYear.value + offset, viewMonth.value, 1)
  viewYear.value = nextView.getFullYear()
  viewMonth.value = nextView.getMonth()
}

function goToMonth(offset: number) {
  const nextView = new Date(viewYear.value, viewMonth.value + offset, 1)
  viewYear.value = nextView.getFullYear()
  viewMonth.value = nextView.getMonth()
}

function pickDay(date: Date) {
  const nextDate = new Date(draft.value)
  nextDate.setFullYear(date.getFullYear(), date.getMonth(), date.getDate())
  updateDraft(nextDate)
  viewYear.value = date.getFullYear()
  viewMonth.value = date.getMonth()
}

function pickHour(hour: number) {
  const nextDate = new Date(draft.value)
  nextDate.setHours(hour)
  updateDraft(nextDate)
  scrollTimeColumns()
}

function pickMinute(minute: number) {
  const nextDate = new Date(draft.value)
  nextDate.setMinutes(minute)
  updateDraft(nextDate)
  scrollTimeColumns()
}

function pickSecond(second: number) {
  const nextDate = new Date(draft.value)
  nextDate.setSeconds(second)
  updateDraft(nextDate)
  scrollTimeColumns()
}

function pickToday() {
  const now = createCurrentDate()
  updateDraft(now)
  viewYear.value = now.getFullYear()
  viewMonth.value = now.getMonth()
  scrollTimeColumns()
}

function clearValue() {
  emit('update:modelValue', '')
  emit('change', '')
  closePicker({ restoreFocus: true })
}

function confirmValue() {
  const nextValue = formatLocalDateTime(draft.value)
  emit('update:modelValue', nextValue)
  emit('change', nextValue)
  closePicker({ restoreFocus: true })
}

function scrollTimeColumns() {
  nextTick(() => {
    hourRefs.value[selectedHour.value]?.scrollIntoView({ block: 'nearest' })
    minuteRefs.value[selectedMinute.value]?.scrollIntoView({ block: 'nearest' })
    secondRefs.value[selectedSecond.value]?.scrollIntoView({ block: 'nearest' })
  })
}

function resolveElement(element: Element | ComponentPublicInstance | null) {
  if (element instanceof Element) {
    return element
  }

  if (element && '$el' in element && element.$el instanceof Element) {
    return element.$el
  }

  return null
}

function setHourRef(element: Element | ComponentPublicInstance | null, index: number) {
  hourRefs.value[index] = resolveElement(element) as HTMLButtonElement | null
}

function setMinuteRef(element: Element | ComponentPublicInstance | null, index: number) {
  minuteRefs.value[index] = resolveElement(element) as HTMLButtonElement | null
}

function setSecondRef(element: Element | ComponentPublicInstance | null, index: number) {
  secondRefs.value[index] = resolveElement(element) as HTMLButtonElement | null
}

function handleTriggerKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    togglePicker()
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    openPicker()
  }
}

function handlePanelKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closePicker({ restoreFocus: true })
    return
  }

  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    confirmValue()
    return
  }

  if (event.key === 'Tab') {
    closePicker()
  }
}

function handleDocumentPointerDown(event: MouseEvent | TouchEvent) {
  const target = event.target
  if (!(target instanceof Node)) {
    return
  }

  if (!rootRef.value?.contains(target) && !panelRef.value?.contains(target)) {
    closePicker()
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleDocumentPointerDown)
  document.addEventListener('touchstart', handleDocumentPointerDown)
  window.addEventListener('resize', updatePanelPosition)
  window.addEventListener('scroll', updatePanelPosition, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleDocumentPointerDown)
  document.removeEventListener('touchstart', handleDocumentPointerDown)
  window.removeEventListener('resize', updatePanelPosition)
  window.removeEventListener('scroll', updatePanelPosition, true)
})
</script>

<template>
  <FormField
    :label="label"
    :hint="hint"
    :message="message"
    :required="required"
    :inline="inline"
  >
    <div
      ref="rootRef"
      class="ui-control ui-control--datetime ui-date-time"
      :class="{
        'ui-control--with-icon': Boolean(icon),
        'ui-control--open': isOpen,
      }"
    >
      <span v-if="icon" class="ui-control__icon material-symbols-outlined">{{ icon }}</span>
      <button
        ref="triggerRef"
        class="ui-control__native ui-control__trigger"
        type="button"
        :disabled="isDisabled"
        :aria-expanded="isOpen"
        aria-haspopup="dialog"
        v-bind="attrs"
        @click="togglePicker"
        @keydown="handleTriggerKeydown"
      >
        <span
          class="ui-control__value"
          :class="{ 'ui-control__value--placeholder': !modelValue && Boolean(placeholder) }"
        >
          {{ displayLabel }}
        </span>
      </button>
      <span class="ui-control__symbol material-symbols-outlined" aria-hidden="true">
        {{ isOpen ? 'keyboard_arrow_up' : 'calendar_month' }}
      </span>

      <Teleport to="body">
        <transition name="ui-popover">
          <div
            v-if="isOpen"
            ref="panelRef"
            class="ui-date-time__panel"
            :style="panelStyle"
            role="dialog"
            aria-modal="false"
            @keydown="handlePanelKeydown"
          >
          <div class="ui-date-time__toolbar">
            <div class="ui-date-time__toolbar-value">{{ draftDisplayLabel }}</div>
          </div>

          <div class="ui-date-time__body">
            <section class="ui-date-time__calendar">
              <div class="ui-date-time__calendar-header">
                <div class="ui-date-time__nav-group">
                  <button class="ui-date-time__nav" type="button" @click="goToYear(-1)">
                    <span class="material-symbols-outlined" aria-hidden="true">keyboard_double_arrow_left</span>
                  </button>
                  <button class="ui-date-time__nav" type="button" @click="goToMonth(-1)">
                    <span class="material-symbols-outlined" aria-hidden="true">chevron_left</span>
                  </button>
                </div>

                <strong>{{ monthLabel }}</strong>

                <div class="ui-date-time__nav-group">
                  <button class="ui-date-time__nav" type="button" @click="goToMonth(1)">
                    <span class="material-symbols-outlined" aria-hidden="true">chevron_right</span>
                  </button>
                  <button class="ui-date-time__nav" type="button" @click="goToYear(1)">
                    <span class="material-symbols-outlined" aria-hidden="true">keyboard_double_arrow_right</span>
                  </button>
                </div>
              </div>

              <div class="ui-date-time__weekdays">
                <span v-for="weekday in WEEKDAY_LABELS" :key="weekday">{{ weekday }}</span>
              </div>

              <div class="ui-date-time__grid">
                <button
                  v-for="cell in calendarCells"
                  :key="cell.key"
                  class="ui-date-time__day"
                  :class="{
                    'ui-date-time__day--muted': !cell.inCurrentMonth,
                    'ui-date-time__day--today': cell.isToday,
                    'ui-date-time__day--selected': cell.isSelected,
                  }"
                  type="button"
                  @click="pickDay(cell.date)"
                >
                  {{ cell.label }}
                </button>
              </div>
            </section>

            <section class="ui-date-time__time">
              <div class="ui-date-time__time-current">{{ draftDisplayLabel }}</div>

              <div class="ui-date-time__time-columns">
                <div class="ui-date-time__time-group">
                  <span class="ui-date-time__time-label">时</span>
                  <div class="ui-date-time__time-list">
                    <button
                      v-for="(hour, index) in hourOptions"
                      :key="hour"
                      :ref="(element) => setHourRef(element, index)"
                      class="ui-date-time__time-option"
                      :class="{ 'ui-date-time__time-option--selected': selectedHour === hour }"
                      type="button"
                      @click="pickHour(hour)"
                    >
                      {{ String(hour).padStart(2, '0') }}
                    </button>
                  </div>
                </div>

                <div class="ui-date-time__time-group">
                  <span class="ui-date-time__time-label">分</span>
                  <div class="ui-date-time__time-list">
                    <button
                      v-for="(minute, index) in minuteOptions"
                      :key="minute"
                      :ref="(element) => setMinuteRef(element, index)"
                      class="ui-date-time__time-option"
                      :class="{ 'ui-date-time__time-option--selected': selectedMinute === minute }"
                      type="button"
                      @click="pickMinute(minute)"
                    >
                      {{ String(minute).padStart(2, '0') }}
                    </button>
                  </div>
                </div>

                <div class="ui-date-time__time-group">
                  <span class="ui-date-time__time-label">秒</span>
                  <div class="ui-date-time__time-list">
                    <button
                      v-for="(second, index) in secondOptions"
                      :key="second"
                      :ref="(element) => setSecondRef(element, index)"
                      class="ui-date-time__time-option"
                      :class="{ 'ui-date-time__time-option--selected': selectedSecond === second }"
                      type="button"
                      @click="pickSecond(second)"
                    >
                      {{ String(second).padStart(2, '0') }}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div class="ui-date-time__footer">
            <div class="ui-date-time__footer-actions">
              <button
                v-if="clearable"
                class="ui-date-time__text-button"
                type="button"
                @click="clearValue"
              >
                清除
              </button>
              <button class="ui-date-time__text-button" type="button" @click="pickToday">
                今天
              </button>
            </div>
            <button class="ui-date-time__confirm" type="button" @click="confirmValue">确定</button>
          </div>
          </div>
        </transition>
      </Teleport>
    </div>
  </FormField>
</template>
