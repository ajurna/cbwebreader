<template>
  <nav aria-label="breadcrumb" class="bg-black/5 px-5 py-2 dark:bg-panel">
    <ol class="flex flex-wrap items-center gap-2">
      <template v-for="(item, index) in crumbs" :key="item.id">
        <template v-if="index !== crumbs.length - 1">
          <li v-if="item.selector">
            <router-link :to="{'name': 'browse', params: { selector: item.selector }}" class="no-underline text-black dark:text-white">{{ item.name }}</router-link>
          </li>
          <li v-else-if="item.route">
            <router-link :to="item.route" class="no-underline text-black dark:text-white">{{ item.name }}</router-link>
          </li>
          <li v-else>
            <router-link :to="{'name': 'browse'}" class="no-underline text-black dark:text-white">{{ item.name }}</router-link>
          </li>
        </template>
        <li class="text-black/60 dark:text-white/60" v-else aria-current="page">{{ item.name }}</li>
      </template>
    </ol>
  </nav>

</template>

<script>
import api from "@/api";
export default {
  name: "TheBreadcrumbs",
  components: { },
  data () {
    return {
      crumbs: []
  }},
  props: {
    selector: String,
    manual_crumbs: Object
  },
  methods: {
    updateBreadcrumbs () {
      if (this.selector) {
        let breadcrumb_url = '/api/browse/' + this.selector + '/breadcrumbs/'
        api.get(breadcrumb_url)
            .then(response => {
              this.crumbs = response.data
            })
            .catch((error) => {
              console.log(error)
            })
      }else if (this.manual_crumbs){
        this.crumbs = this.manual_crumbs
      } else {
        this.crumbs = [{id: 0, selector: '', name: 'Home'}]
      }
    },
  },
  watch: {
    selector() {
      this.updateBreadcrumbs()
    },
    manual_crumbs () {
      this.updateBreadcrumbs()
    }
  },
  mounted () {
    this.updateBreadcrumbs()
  },
}
</script>
