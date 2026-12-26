<script setup lang="ts">
const { flash, hideFlash, restoreFlash, registerListener } = useFlash();
let timer: ReturnType<typeof setTimeout> | null = null;

const scheduleHide = () => {
  if (timer) {
    clearTimeout(timer);
  }

  if (!flash.value) {
    return;
  }

  timer = setTimeout(() => hideFlash(), Math.max(0, flash.value.expiresAt - Date.now()));
};

onMounted(() => {
  restoreFlash();
  registerListener();
  scheduleHide();
});

watch(
  () => flash.value?.expiresAt,
  () => scheduleHide(),
);
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0 -translate-y-2"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 -translate-y-2"
  >
    <div
      v-if="flash"
      class="fixed right-5 top-5 z-50 w-[min(22rem,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border shadow-lg"
      :class="
        flash.type === 'error'
          ? 'border-clay-300 bg-clay-50 text-clay-800 dark:border-clay-700 dark:bg-clay-900/60 dark:text-clay-100'
          : 'border-moss-300 bg-moss-50 text-moss-800 dark:border-moss-700 dark:bg-moss-900/60 dark:text-moss-100'
      "
      role="status"
    >
      <p class="px-4 py-3 text-sm font-medium">{{ flash.message }}</p>
      <div
        class="h-0.5 origin-left animate-toast-progress"
        :class="flash.type === 'error' ? 'bg-clay-500' : 'bg-moss-500'"
      />
    </div>
  </Transition>
</template>
