<template>
  <div aria-hidden="true" class="photo-bg-wrap">
    <Transition name="photo-fade">
      <div
        v-if="imageUrl"
        :key="imageUrl"
        class="photo-bg-img"
        :style="{ backgroundImage: `url('${imageUrl}')` }"
      />
    </Transition>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  imageUrl: string;
}>();
</script>

<style scoped>
.photo-bg-wrap {
  position: absolute;
  inset: 0;
  background: #10173d;
  overflow: hidden;
  pointer-events: none;
}

.photo-bg-img {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.photo-fade-enter-active,
.photo-fade-leave-active {
  transition: opacity 1.4s ease;
}

.photo-fade-enter-from,
.photo-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .photo-fade-enter-active,
  .photo-fade-leave-active {
    transition: none;
  }
}

[data-reduced-motion='true'] .photo-fade-enter-active,
[data-reduced-motion='true'] .photo-fade-leave-active {
  transition: none;
}
</style>
