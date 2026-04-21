<script setup lang="ts">
import { useAttrs } from 'vue'

import FormField from './FormField.vue'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null
    label?: string
    hint?: string
    message?: string
    placeholder?: string
    type?: string
    required?: boolean
    inline?: boolean
    icon?: string
  }>(),
  {
    modelValue: '',
    hint: '',
    message: '',
    placeholder: '',
    type: 'text',
    required: false,
    inline: false,
    icon: '',
  },
)

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
  (event: 'change', value: string): void
}>()

const attrs = useAttrs()

function handleInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}

function handleChange(event: Event) {
  emit('change', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <FormField
    :label="label"
    :hint="hint"
    :message="message"
    :required="required"
    :inline="inline"
  >
    <div class="ui-control" :class="{ 'ui-control--with-icon': Boolean(icon) }">
      <span v-if="icon" class="ui-control__icon material-symbols-outlined">{{ icon }}</span>
      <input
        class="ui-control__native"
        :value="modelValue ?? ''"
        :type="type"
        :placeholder="placeholder"
        v-bind="attrs"
        @input="handleInput"
        @change="handleChange"
      >
    </div>
  </FormField>
</template>
