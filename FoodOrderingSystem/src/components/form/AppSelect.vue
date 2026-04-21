<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, watch, type ComponentPublicInstance } from 'vue'

import FormField from './FormField.vue'

defineOptions({
  inheritAttrs: false,
})

type SelectValue = string | number | boolean

interface SelectOption {
  label: string
  value: SelectValue
  disabled?: boolean
}

let selectId = 0

const props = withDefaults(
  defineProps<{
    modelValue?: SelectValue | null
    options: SelectOption[]
    label?: string
    hint?: string
    message?: string
    placeholder?: string
    required?: boolean
    inline?: boolean
    icon?: string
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
  },
)

const emit = defineEmits<{
  (event: 'update:modelValue', value: SelectValue | ''): void
  (event: 'change', value: SelectValue | ''): void
}>()

const attrs = useAttrs()
const listboxId = `ui-select-${selectId += 1}`
const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const optionRefs = ref<Array<HTMLButtonElement | null>>([])
const isOpen = ref(false)
const activeIndex = ref(-1)

const isDisabled = computed(() => attrs.disabled === '' || attrs.disabled === true || attrs.disabled === 'true')
const selectedIndex = computed(() => props.options.findIndex((option) => Object.is(option.value, props.modelValue)))
const selectedOption = computed(() => (selectedIndex.value >= 0 ? props.options[selectedIndex.value] : null))
const displayLabel = computed(() => selectedOption.value?.label ?? props.placeholder ?? '')

watch(selectedIndex, (index) => {
  if (!isOpen.value) {
    activeIndex.value = index
  }
})

function resolveElement(element: Element | ComponentPublicInstance | null) {
  if (element instanceof Element) {
    return element
  }

  if (element && '$el' in element && element.$el instanceof Element) {
    return element.$el
  }

  return null
}

function setOptionRef(element: Element | ComponentPublicInstance | null, index: number) {
  optionRefs.value[index] = resolveElement(element) as HTMLButtonElement | null
}

function findEnabledIndex(startIndex: number, direction: 1 | -1) {
  if (!props.options.length) {
    return -1
  }

  for (let offset = 0; offset < props.options.length; offset += 1) {
    const nextIndex = (startIndex + offset * direction + props.options.length) % props.options.length
    if (!props.options[nextIndex]?.disabled) {
      return nextIndex
    }
  }

  return -1
}

function focusActiveOption() {
  nextTick(() => {
    optionRefs.value[activeIndex.value]?.focus()
  })
}

function openMenu() {
  if (isDisabled.value || !props.options.length) {
    return
  }

  isOpen.value = true
  activeIndex.value = selectedIndex.value >= 0 ? selectedIndex.value : findEnabledIndex(0, 1)
  focusActiveOption()
}

function closeMenu({ restoreFocus = false } = {}) {
  isOpen.value = false
  activeIndex.value = selectedIndex.value

  if (restoreFocus) {
    nextTick(() => triggerRef.value?.focus())
  }
}

function toggleMenu() {
  if (isOpen.value) {
    closeMenu()
    return
  }

  openMenu()
}

function emitSelection(option: SelectOption | null) {
  const nextValue = option?.value ?? ''
  emit('update:modelValue', nextValue)
  emit('change', nextValue)
}

function selectOption(index: number) {
  const option = props.options[index]
  if (!option || option.disabled) {
    return
  }

  emitSelection(option)
  closeMenu({ restoreFocus: true })
}

function moveActive(direction: 1 | -1) {
  const nextStart = activeIndex.value >= 0 ? activeIndex.value + direction : direction > 0 ? 0 : props.options.length - 1
  const nextIndex = findEnabledIndex(nextStart, direction)
  if (nextIndex < 0) {
    return
  }

  activeIndex.value = nextIndex
  focusActiveOption()
}

function handleTriggerKeydown(event: KeyboardEvent) {
  if (isDisabled.value) {
    return
  }

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()

    if (!isOpen.value) {
      openMenu()
      return
    }

    moveActive(event.key === 'ArrowDown' ? 1 : -1)
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    toggleMenu()
  }
}

function handleOptionKeydown(event: KeyboardEvent, index: number) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    moveActive(1)
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    moveActive(-1)
    return
  }

  if (event.key === 'Home') {
    event.preventDefault()
    activeIndex.value = findEnabledIndex(0, 1)
    focusActiveOption()
    return
  }

  if (event.key === 'End') {
    event.preventDefault()
    activeIndex.value = findEnabledIndex(props.options.length - 1, -1)
    focusActiveOption()
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu({ restoreFocus: true })
    return
  }

  if (event.key === 'Tab') {
    closeMenu()
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    selectOption(index)
  }
}

function handleDocumentPointerDown(event: MouseEvent | TouchEvent) {
  const target = event.target
  if (!(target instanceof Node)) {
    return
  }

  if (!rootRef.value?.contains(target)) {
    closeMenu()
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleDocumentPointerDown)
  document.addEventListener('touchstart', handleDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleDocumentPointerDown)
  document.removeEventListener('touchstart', handleDocumentPointerDown)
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
      class="ui-control ui-control--select ui-dropdown"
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
        :aria-controls="listboxId"
        :aria-expanded="isOpen"
        aria-haspopup="listbox"
        v-bind="attrs"
        @click="toggleMenu"
        @keydown="handleTriggerKeydown"
      >
        <span
          class="ui-control__value"
          :class="{ 'ui-control__value--placeholder': !selectedOption && Boolean(placeholder) }"
        >
          {{ displayLabel }}
        </span>
      </button>
      <span class="ui-control__symbol material-symbols-outlined" aria-hidden="true">
        {{ isOpen ? 'keyboard_arrow_up' : 'keyboard_arrow_down' }}
      </span>

      <transition name="ui-popover">
        <div
          v-if="isOpen"
          :id="listboxId"
          class="ui-dropdown__panel"
          role="listbox"
        >
          <button
            v-for="(option, index) in options"
            :key="`${index}-${option.label}`"
            :ref="(element) => setOptionRef(element, index)"
            class="ui-dropdown__option"
            :class="{
              'ui-dropdown__option--active': activeIndex === index,
              'ui-dropdown__option--selected': selectedIndex === index,
              'ui-dropdown__option--disabled': option.disabled,
            }"
            type="button"
            role="option"
            :disabled="option.disabled"
            :aria-selected="selectedIndex === index"
            @click="selectOption(index)"
            @keydown="handleOptionKeydown($event, index)"
          >
            {{ option.label }}
          </button>
        </div>
      </transition>
    </div>
  </FormField>
</template>
