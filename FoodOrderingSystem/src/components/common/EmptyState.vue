<script setup lang="ts">
defineProps<{
  title: string
  description: string
}>()
</script>

<template>
  <section class="empty-state-card">
    <div class="empty-state-card__icon">
      <span class="material-symbols-outlined">sentiment_satisfied</span>
    </div>
    <strong>{{ title }}</strong>
    <p>{{ description }}</p>
    <slot />
  </section>
</template>
