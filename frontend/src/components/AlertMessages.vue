<template>
  <!-- Tailwind cannot derive a class from the dynamic message.color, so the two colors the app uses are mapped to utilities. -->
  <div class="flex items-center justify-between gap-2 rounded-card border p-3" :class="({'success': 'border-green-600/40 bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200', 'danger': 'border-red-600/40 bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'})[message.color] || 'border-black/10 bg-white text-black dark:border-white/10 dark:bg-panel dark:text-white'" role="alert" v-for="message in messages" :key="message.text">
    {{message.text}}
    <button type="button" class="rounded-md px-2 py-1" aria-label="Close" @click="this.$emit('removeMessage', message)">×</button>
  </div>
</template>

<script>
export default {
  name: "AlertMessages",
  data() {
    return {
    }
  },
  props: {
    messages: Array
  },
  emits: ['removeMessage']
}
</script>
