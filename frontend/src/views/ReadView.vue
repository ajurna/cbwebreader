<template>
  <the-breadcrumbs :selector="selector" />
  <the-comic-reader :selector="selector" v-if="comic_loaded" :key="selector" />
</template>

<script>
import TheBreadcrumbs from "@/components/TheBreadcrumbs";
import TheComicReader from "@/components/TheComicReader";
import api from "@/api";
export default {
  name: "ReadView",
  components: {TheComicReader, TheBreadcrumbs},
  props: {
    selector: String
  },
  data () {
    return {
      comic_loaded: false,
    }
  },
  methods: {
    checkComicExists() {
      api.get('/api/read/' + this.selector + '/type/')
          .then(() => {
              this.comic_loaded = true
          })
          .catch((error) => {
              // A deleted or moved comic (404) or one above the user's classification limit (403)
              // renders an empty reader, so go back to the listing.
              console.log(error)
              this.$router.push({name: 'browse'})
          })
      }
  },
  mounted () {
    this.checkComicExists()
  }
}
</script>

<style scoped>

</style>
