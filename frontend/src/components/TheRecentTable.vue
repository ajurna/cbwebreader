<template>
  <div class="flex flex-col gap-3 p-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <form class="flex items-center gap-1">
        <label class="px-1" for="selectChoices">Show</label>
        <select class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" id="selectChoices" v-model="this.page_size" @change="this.setPage(this.page)">
          <option value="10">10</option>
          <option value="25">25</option>
          <option value="50">50</option>
          <option value="100">100</option>
        </select>
        <label class="px-1" for="selectChoices">entries</label>
      </form>
      <form class="flex flex-wrap items-center justify-end gap-1">
        <input type="text" class="min-w-[10rem] flex-1 rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" id="floatingInput" placeholder="name@example.com" v-model="search_text" @keyup="this.debounceInput()">
        <label class="px-1 text-black/60 dark:text-white/60" for="floatingInput">Search</label>
      </form>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <h2>Recent Comics - <a :href="'/feed/' + this.feed_id + '/'">Feed</a></h2>
      <span>Mark selected issues as:</span>
      <select class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" name="func" id="func_selector" @change="this.performFunction()" v-model="func_selected">
        <option value="choose">Choose...</option>
        <option value="mark_read">Read</option>
        <option value="mark_unread">Un-Read</option>
        </select>
    </div>
    <div class="rounded-card border border-black/10 bg-white p-3 dark:border-white/10 dark:bg-panel">
      <table class="w-full border-collapse text-sm [&_th]:p-2 [&_th]:text-left [&_td]:p-2 [&_tbody_tr]:border-b [&_tbody_tr]:border-black/10 [&_tbody_tr]:last:border-b-0 dark:[&_tbody_tr]:border-white/10">
        <caption class="sr-only">Recent Comics</caption>
        <thead>
          <tr class="text-xs font-semibold uppercase text-black/60 dark:text-white/60">
            <th scope="col"><input type="checkbox" value="" ref="select-all" aria-label="Select all" @change="selectAll"></th>
            <th scope="col"></th>
            <th scope="col">Comic</th>
            <th scope="col">Date Added</th>
            <th scope="col">status</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="item in comics" :key="item.id">
            <tr>
              <th scope="row"><input type="checkbox" :value="item.selector" ref="comic_selector"></th>
              <td><font-awesome-icon icon='book' /></td>
              <td><router-link class="text-accent" :to="{name: 'read', params: { selector: item.selector }}">{{ item.file_name }}</router-link></td>
              <td class="whitespace-nowrap text-black/60 dark:text-white/60">{{ timeago(item.date_added) }}</td>
              <td><span class="rounded-card bg-black/5 px-2 py-1 dark:bg-white/10">{{ get_status(item) }}</span></td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        Showing page {{ this.page }} of {{ this.page_count }} pages.
      </div>
      <div class="flex justify-end">
        <paginate
          v-model="this.page"
          :page-count="this.page_count"
          :click-handler="this.setPage"
          :prev-text="'Prev'"
          :next-text="'Next'"
          :container-class="'flex flex-wrap items-center gap-1'"
          :page-class="page_class"
          :page-link-class="link_class"
          :prev-class="page_class"
          :prev-link-class="link_class"
          :next-class="page_class"
          :next-link-class="link_class"
          :active-class="'border-accent bg-accent'"
          :disabled-class="'opacity-50'"
        >
        </paginate>
      </div>
    </div>
  </div>
</template>

<script>
import api from "@/api";
import * as timeago from 'timeago.js';
import Paginate from "vuejs-paginate-next";

export default {
  name: "TheRecentTable",
  components: {
    Paginate
  },
  data () {
    return {
      page: 1,
      page_size: 10,
      page_count: 1,
      search_text: '',
      comics: [],
      timeout: null,
      func_selected: 'choose',
      feed_id: '',
      page_class: 'rounded-card border border-black/15 px-2 py-1 dark:border-white/15',
      link_class: 'cursor-pointer text-black dark:text-white'
  }},
  computed: {
  },
  methods: {
    updateComicList () {
      let comic_list_url = '/api/recent/'
      let params = { params: { page: this.page, page_size: this.page_size } }

      if (this.search_text) {
        params.params.search_text = this.search_text
      }

      api.get(comic_list_url, params)
      .then(response => {
        this.comics = response.data.results
        this.page_count = Math.ceil(response.data.count / this.page_size)
      })
      .catch((error) => {
        if (error.response.data.detail === 'Invalid page.') {
          this.setPage(1)
        } else {
          console.log(error)
        }
      })
    },
    timeago(input) {
      return timeago.format(input)
    },
    get_status(item) {
      if (item.unread || item.unread === null) {
        return "Unread"
      } else if (item.finished) {
        return "Finished"
      } else {
        return item.last_read_page + ' / ' + item.page_count
      }
    },
    setPage(page) {
      this.page = page
      this.updateComicList()
    },
    selectAll() {
      const checked = this.$refs['select-all'].checked
      this.$refs.comic_selector.forEach((box) => {
        box.checked = checked
      })
    },
    debounceInput() {
      clearTimeout(this.timeout)
      this.timeout = setTimeout(() => {
        this.setPage(this.page)
      }, 500)
    },
    performFunction() {
      let selected_ids = []
      this.$refs.comic_selector.forEach((selector) => {
        if (selector.checked){
          selected_ids.push(selector.value)
        }
      })
      if (this.func_selected === 'mark_read') {
        let comic_mark_read = '/api/action/mark_read/'
        const payload = { selectors: selected_ids }
        api.put(comic_mark_read, payload).then(() => {
          this.updateComicList()
          this.func_selected = "choose"
        })
      } else if (this.func_selected === 'mark_unread') {
        let comic_mark_unread = '/api/action/mark_unread/'
        const payload = { selectors: selected_ids }
        api.put(comic_mark_unread, payload).then(() => {
          this.updateComicList()
          this.func_selected = "choose"
        })
      } else {
        this.func_selected = 'choose'
      }
    }
  },
  mounted() {
    this.updateComicList()
    let comic_mark_unread = '/api/account/feed_id/'
    api.get(comic_mark_unread).then((response) => {
      this.feed_id = response.data.feed_id
    })
  },
  beforeUnmount() {
    clearTimeout(this.timeout)
  },
}
</script>
