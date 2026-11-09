<template>
  <div class="mx-auto max-w-7xl p-2" v-if="comics.length">
    <h4>Continue reading</h4>
    <div class="flex flex-nowrap gap-3 overflow-x-auto pb-2">
      <router-link class="w-[150px] flex-none rounded-card border border-black/10 bg-white p-2 text-inherit no-underline dark:border-white/10 dark:bg-panel" v-for="item in comics" :key="item.selector" :to="{ name: 'read', params: { selector: item.selector } }">
        <div class="relative">
          <img :src="item.thumbnail" :alt="item.title" class="h-[200px] w-full rounded-md object-cover bg-black/10 dark:bg-white/15" />
          <!-- fill stays a bare hook class: test/continuereading.test.js finds the bar by it. -->
          <div class="mt-1 h-1 rounded-full bg-black/10 dark:bg-white/15"><div class="fill h-full rounded-full bg-accent" :style="{ width: percent(item) }"></div></div>
        </div>
        <div class="pt-1 text-[0.9rem]">
          <div class="truncate">{{ item.title }}</div>
          <div class="text-[0.8rem] text-black/60 dark:text-white/60" v-if="item.on_deck"><span class="rounded bg-accent px-1.5 py-0.5 text-[0.75rem] text-white">On deck</span></div>
          <div class="text-[0.8rem] text-black/60 dark:text-white/60" v-else>{{ item.progress }} / {{ item.total }} · {{ timeago(item.last_read_time) }}</div>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script>
import api from '@/api'
import * as timeago from 'timeago.js'

export default {
  name: 'TheContinueReading',
  props: {
    selector: { type: String, default: '' }
  },
  data () {
    return {
      comics: []
    }
  },
  methods: {
    updateContinueReading () {
      const url = this.selector ? '/api/read/continue/?directory=' + this.selector : '/api/read/continue/'
      api.get(url)
        .then((response) => {
          this.comics = response.data
        })
    },
    percent (item) {
      return (item.total ? Math.round((item.progress / item.total) * 100) : 0) + '%'
    },
    timeago (input) {
      return timeago.format(input)
    }
  },
  mounted () {
    this.updateContinueReading()
  }
}
</script>
