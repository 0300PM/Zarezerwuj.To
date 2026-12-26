<script setup lang="ts">
const props = defineProps<{ currentPage: number; lastPage: number; total: number }>();
const emit = defineEmits<{ change: [page: number] }>();

const pages = computed(() => {
  const start = Math.max(1, props.currentPage - 2);
  const end = Math.min(props.lastPage, start + 4);

  return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
});
</script>

<template>
  <nav v-if="lastPage > 1" class="flex flex-wrap items-center justify-between gap-3 pt-4" aria-label="Pagination">
    <p class="text-xs font-medium text-ink-500 dark:text-ink-300">
      {{ currentPage }} / {{ lastPage }} · {{ total }}
    </p>
    <ul class="flex items-center gap-1">
      <li>
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-sm text-ink-600 transition hover:bg-ink-100 disabled:opacity-40 dark:text-ink-200 dark:hover:bg-ink-800"
          :disabled="currentPage <= 1"
          @click="emit('change', currentPage - 1)"
        >
          ‹
        </button>
      </li>
      <li v-for="page in pages" :key="page">
        <button
          type="button"
          class="min-w-9 rounded-lg px-3 py-1.5 text-sm font-medium transition"
          :class="
            page === currentPage
              ? 'bg-moss-600 text-white'
              : 'text-ink-600 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-ink-800'
          "
          @click="emit('change', page)"
        >
          {{ page }}
        </button>
      </li>
      <li>
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-sm text-ink-600 transition hover:bg-ink-100 disabled:opacity-40 dark:text-ink-200 dark:hover:bg-ink-800"
          :disabled="currentPage >= lastPage"
          @click="emit('change', currentPage + 1)"
        >
          ›
        </button>
      </li>
    </ul>
  </nav>
</template>
