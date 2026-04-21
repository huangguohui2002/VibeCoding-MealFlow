<script setup lang="ts">
import { useAttrs } from 'vue'

import FormField from './FormField.vue'

defineOptions({
  inheritAttrs: false,
})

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
    rows?: number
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
    rows: 4,
  },
)

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

const attrs = useAttrs()

function handleInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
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
    <div class="ui-control ui-control--textarea" :class="{ 'ui-control--with-icon': Boolean(icon) }">
      <span v-if="icon" class="ui-control__icon material-symbols-outlined">{{ icon }}</span>
      <textarea
        class="ui-control__native ui-control__native--textarea"
        :value="modelValue ?? ''"
        :placeholder="placeholder"
        :rows="rows"
        v-bind="attrs"
        @input="handleInput"
      />
    </div>
  </FormField>
</template>
