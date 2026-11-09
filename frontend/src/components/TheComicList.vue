<template>
  <div class="flex flex-col gap-3 p-2">
    <div class="relative flex flex-wrap items-center gap-2">
      <input class="min-w-[10rem] flex-1 rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" aria-label="Filter comics by name" placeholder="Search" v-model="this.filters.search_string" @input="queueUpdate">
      <button type="button" class="rounded-card border px-3 py-2" :class="(!filters.filter_read && !filters.filter_unread? 'border-accent bg-accent text-white' : 'border-black/15 dark:border-white/15')" @click="setFilter(null)">All</button>
      <button type="button" class="rounded-card border px-3 py-2" :class="(filters.filter_read && !filters.filter_unread? 'border-accent bg-accent text-white' : 'border-black/15 dark:border-white/15')" @click="setFilter('read')">Read</button>
      <button type="button" class="rounded-card border px-3 py-2" :class="(!filters.filter_read && filters.filter_unread? 'border-accent bg-accent text-white' : 'border-black/15 dark:border-white/15')" @click="setFilter('unread')">Un-read</button>
      <details class="relative">
        <summary class="cursor-pointer rounded-card border border-black/15 px-3 py-2 dark:border-white/15" >Action</summary>
        <ul class="absolute left-0 top-full z-10 w-max rounded-card border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-panel">
          <li><a class="flex items-center gap-2 px-2 py-1 cursor-pointer" @click="markAll('mark_unread')"><font-awesome-icon icon='book' />Mark Un-read</a></li>
          <li><a class="flex items-center gap-2 px-2 py-1 cursor-pointer" @click="markAll('mark_read')"><font-awesome-icon icon='book-open' />Mark read</a></li>
        </ul>
      </details>
      <button type="button" class="rounded-card border border-black/15 px-3 py-2 dark:border-white/15" :disabled="scanning" title="Read this folder from disk again" @click="scanFolder">
        <font-awesome-icon icon='refresh' />{{ scanning ? 'Scanning…' : 'Scan' }}
      </button>
    </div>
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      <template v-if="loading && comics.length === 0">
        <div class="col-span-full py-2">
          <div class="h-2 rounded-full bg-accent animate-pulse" role="progressbar" aria-label="Loading data" aria-valuenow="100" aria-valuemin="0" aria-valuemax="100"></div>
        </div>
      </template>
      <template v-else>
        <template v-for="comic in comics" :key="comic.selector" >
          <comic-card :data="comic" @updateComicList="updateComicList" @markPreviousRead="markPreviousRead" @updateThumbnail="updateThumbnail" />
        </template>
      </template>
    </div>
    <p ref="sentinel" class="py-2 text-black/60 dark:text-white/60" aria-live="polite"><span v-if="comics.length < count">{{ loading ? 'Loading more…' : 'Scroll for more' }}</span></p>
  </div>
</template>

<script>
import ComicCard from "@/components/ComicCard";
import api from '@/api'
import store from "@/store";

export default {
  name: "TheComicList",
  components: {ComicCard},
  data () {
    return {
      comics: [],
      breadcrumbs: [
        {id: 0, selector: '', name: 'Home'}
      ],
      filters: {
        search_string: '',
        filter_read: false,
        filter_unread: false
      },
      page: 0,
      page_size: 10,
      count: 0,
      loading: true,
      scanning: false,
      timeout: null,
      observer: null
  }},
  props: {
    selector: String
  },
  methods: {
    filter_id () {
      return this.selector ? this.selector : 'home'
    },
    query (page) {
      let params = { params: { page: page, page_size: this.page_size } }
      if (this.filters.search_string) {
        params.params.search = this.filters.search_string
      }
      if (this.filters.filter_read) {
        params.params.read = 'true'
      } else if (this.filters.filter_unread) {
        params.params.read = 'false'
      }
      return params
    },
    // Refetching every page already on screen is what keeps the user's place after an
    // action; a single page request would throw them back to the top of the list.
    updateComicList () {
      this.load(Array.from({ length: Math.max(this.page, 1) }, (_, i) => i + 1), false)
    },
    load (pages, append) {
      let comic_list_url = '/api/browse/'
      if (this.selector) {
        comic_list_url += this.selector + '/'
      }
      this.loading = true
      Promise.all(pages.map(page => api.get(comic_list_url, this.query(page))))
        .then(responses => {
          const results = responses.flatMap(r => r.data.results)
          this.count = responses[0].data.count
          this.comics = append ? this.comics.concat(results) : results
          this.page = pages[pages.length - 1]
          this.loading = false
        })
        .catch((error) => {
          // DRF answers 404 'Invalid page.' for a page past the end, so nothing more exists.
          if (error.response && error.response.data && error.response.data.detail === 'Invalid page.') {
            this.count = this.comics.length
          } else {
            console.log(error)
          }
          this.loading = false
        })
    },
    loadNext () {
      if (this.loading || this.comics.length >= this.count) {
        return
      }
      this.load([this.page + 1], true)
    },
    // Search and the read/unread buttons filter on the server, so what is shown matches the
    // filter. Debounce so typing does not send one request per keystroke.
    queueUpdate () {
      clearTimeout(this.timeout)
      this.timeout = setTimeout(() => this.updateComicList(), 500)
    },
    setFilter (which) {
      this.filters.filter_read = which === 'read'
      this.filters.filter_unread = which === 'unread'
      this.queueUpdate()
    },
    scanFolder () {
      this.scanning = true
      api.post('/api/browse/scan/', { selector: this.selector || null })
        .then(response => {
          this.count = response.data.count
          this.comics = response.data.results
          this.page = 1
          this.scanning = false
        })
        .catch((error) => {
          console.log(error)
          this.scanning = false
        })
    },
    markPreviousRead (selector) {
      let selectors = []
      this.comics.every((item) => {
        if (item.selector === selector) {
          selectors.push(item.selector)
          return false
        } else {
          if (item.type === 'ComicBook') {
            selectors.push(item.selector)
          }
          return true
        }
      })
      let payload = { selectors: selectors }
      api.put('/api/action/mark_read/', payload).then(() => {
        this.updateComicList()
      })
    },
    markAll (action) {
      // Only the books that have been loaded, because that is what the user can see.
      let selectors = []
      this.comics.filter(item => item.type === 'ComicBook').forEach((item) => {selectors.push(item.selector)})
      let payload = { selectors: selectors }
      api.put('/api/action/' + action + '/', payload).then(() => {
        this.updateComicList()
      })
    },
    updateThumbnail(resp){
      this.comics.find(i => i.selector === resp.selector).thumbnail = resp.thumbnail
    }
  },
  mounted () {
    let filter_id = this.filter_id()
    if (!(filter_id in store.state.filters)) {
      store.state.filters[filter_id] = this.filters
    } else {
      this.filters = store.state.filters[filter_id]
    }
    this.updateComicList()
    this.observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        this.loadNext()
      }
    })
    this.observer.observe(this.$refs.sentinel)
  },
  beforeUnmount () {
    clearTimeout(this.timeout)
    this.observer.disconnect()
  },
  watch: {
    filters() {
      store.state.filters[this.filter_id()] = this.filters
    }
  },
}
</script>
