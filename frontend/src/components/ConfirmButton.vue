<template>
  <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Basic example">
    <button type="button" class="cursor-pointer rounded-md px-3 py-2 text-white" :class="({danger: 'bg-red-600', success: 'bg-green-600'})[color] || 'bg-accent'" v-if="!confirm" @click="confirm = !confirm">{{ label }}</button>
    <button type="button" class="cursor-pointer rounded-md border border-green-600 px-3 py-2 text-green-700 dark:text-green-300 whitespace-nowrap" v-if="confirm" @click="performAction">
      <font-awesome-icon icon="check" />Yes
    </button>
    <button type="button" class="cursor-pointer rounded-md border border-red-600 px-3 py-2 text-red-700 dark:text-red-300 whitespace-nowrap" v-if="confirm" @click="confirm = !confirm">
      <font-awesome-icon icon='times' />No
    </button>
  </div>
</template>
<script>
export default {
  name: 'confirm-button',
  data () {
    return {
      confirm: false,
    }
  },
  props: {
    label: String,
    color: {
      type: String,
      default: 'danger'
    },
    action: {}
  },
  methods: {
    performAction() {
      this.action()
      this.confirm = false
    }
  }
}
</script>
