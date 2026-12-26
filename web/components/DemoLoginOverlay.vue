<script setup lang="ts">
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; done: [] }>();

const { startDemo } = useAuth();

const DEMO_EMAIL = 'demo@zarezerwuj.to';
const DEMO_PASSWORD = 'demo1234';

const typedEmail = ref('');
const typedPassword = ref('');
const phase = ref<'typing' | 'checking' | 'done'>('typing');
const timers: ReturnType<typeof setTimeout>[] = [];

const clearTimers = () => {
  while (timers.length > 0) {
    clearTimeout(timers.pop() as ReturnType<typeof setTimeout>);
  }
};

const run = async () => {
  clearTimers();
  typedEmail.value = '';
  typedPassword.value = '';
  phase.value = 'typing';

  const type = (target: typeof typedEmail, text: string, startAt: number, perChar: number) => {
    for (let index = 1; index <= text.length; index += 1) {
      timers.push(
        setTimeout(() => {
          target.value = text.slice(0, index);
        }, startAt + index * perChar),
      );
    }

    return startAt + text.length * perChar;
  };

  const afterEmail = type(typedEmail, DEMO_EMAIL, 260, 55);
  const afterPassword = type(typedPassword, DEMO_PASSWORD, afterEmail + 320, 70);

  timers.push(
    setTimeout(() => {
      phase.value = 'checking';
    }, afterPassword + 420),
  );

  timers.push(
    setTimeout(async () => {
      phase.value = 'done';
      await startDemo();
      emit('done');
    }, afterPassword + 1500),
  );
};

watch(
  () => props.open,
  (open) => {
    if (open) {
      void run();
    } else {
      clearTimers();
    }
  },
);

onBeforeUnmount(clearTimers);

const skip = () => {
  clearTimers();
  emit('close');
};
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="open" class="fixed inset-0 z-50 grid place-items-center bg-ink-950/70 px-5 backdrop-blur-sm">
        <div class="w-full max-w-sm overflow-hidden rounded-card border border-ink-800 bg-ink-900 shadow-2xl">
          <div class="flex items-center gap-2 border-b border-ink-800 px-5 py-3">
            <span class="h-2.5 w-2.5 rounded-full bg-clay-500" />
            <span class="h-2.5 w-2.5 rounded-full bg-clay-300" />
            <span class="h-2.5 w-2.5 rounded-full bg-moss-500" />
            <span class="ml-2 font-mono text-xs text-ink-300">zarezerwuj.to — logowanie demo</span>
          </div>

          <div class="space-y-4 px-5 py-6">
            <div class="space-y-1.5">
              <span class="block text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-400">E-mail</span>
              <div class="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-950 px-3 py-2.5">
                <span class="font-mono text-sm text-ink-50">{{ typedEmail }}</span>
                <span v-if="phase === 'typing' && typedEmail.length < DEMO_EMAIL.length" class="inline-block h-4 w-[2px] animate-pulse bg-moss-400" />
              </div>
            </div>

            <div class="space-y-1.5">
              <span class="block text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-400">Hasło</span>
              <div class="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-950 px-3 py-2.5">
                <span class="font-mono text-sm tracking-[0.3em] text-ink-50">{{ '•'.repeat(typedPassword.length) }}</span>
                <span
                  v-if="phase === 'typing' && typedEmail.length === DEMO_EMAIL.length && typedPassword.length < DEMO_PASSWORD.length"
                  class="inline-block h-4 w-[2px] animate-pulse bg-moss-400"
                />
              </div>
            </div>

            <div class="flex items-center justify-between gap-3 pt-1">
              <span class="flex items-center gap-2 text-xs font-medium text-ink-300">
                <span
                  v-if="phase !== 'typing'"
                  class="inline-block h-3 w-3 rounded-full border-2 border-moss-400 border-t-transparent"
                  :class="phase === 'checking' ? 'animate-spin' : ''"
                />
                {{ phase === 'typing' ? 'Wpisywanie danych…' : phase === 'checking' ? 'Weryfikacja konta demo…' : 'Gotowe — otwieram panel' }}
              </span>
              <button type="button" class="text-xs font-semibold text-ink-400 transition hover:text-ink-100" @click="skip">
                Pomiń
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
