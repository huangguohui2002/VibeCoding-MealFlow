<script setup lang="ts">
defineProps<{
  label?: string
  hint?: string
  message?: string
  required?: boolean
  inline?: boolean
}>()
</script>

<template>
  <label class="ui-field" :class="{ 'ui-field--inline': inline }">
    <span v-if="label || $slots.label" class="ui-field__label">
      <slot name="label">{{ label }}</slot>
      <span v-if="required" class="ui-field__required" aria-hidden="true">*</span>
    </span>

    <slot />

    <span v-if="hint || $slots.hint" class="ui-field__hint">
      <slot name="hint">{{ hint }}</slot>
    </span>

    <span v-if="message || $slots.message" class="ui-field__message">
      <slot name="message">{{ message }}</slot>
    </span>
  </label>
</template>
