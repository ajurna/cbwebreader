<template>
  <nav class="flex flex-wrap items-center gap-3 bg-black/5 p-3 dark:bg-panel">
    <a class="flex items-center gap-2 font-semibold" href="#"><img src="/static/img/logo.svg" width="35" class="inline-block align-top" alt="CB"> Web Reader</a>
    <!-- Show these links only when user is authenticated -->
    <ul class="flex flex-wrap items-center gap-3" v-if="isAuthenticated">
      <li>
        <router-link :to="{name: 'browse'}" class="text-black dark:text-white" >Browse</router-link>
      </li>
      <li>
        <router-link :to="{name: 'recent'}" class="text-black dark:text-white" >Recent</router-link>
      </li>
      <li>
        <router-link :to="{name: 'history'}" class="text-black dark:text-white" >History</router-link>
      </li>
      <li>
        <router-link :to="{name: 'account'}" class="text-black dark:text-white" >Account</router-link>
      </li>
      <li>
        <router-link :to="{name: 'user'}" class="text-black dark:text-white" v-if="this.$store.getters.is_superuser">Users</router-link>
      </li>
      <li>
        <a class="cursor-pointer text-black dark:text-white" @click="logout">Log Out</a>
      </li>
    </ul>
    <!-- Show login link when user is not authenticated -->
    <ul class="flex flex-wrap items-center gap-3" v-else>
      <li>
        <router-link :to="{name: 'login'}" class="text-black dark:text-white">Log In</router-link>
      </li>
    </ul>
  </nav>
</template>
<script>
import store from "@/store";
import router from "@/router";
export default {
  name: "TheNavbar",
  components: { },
  data() {
    return {
      visible: false
    }
  },
  computed: {
    isAuthenticated() {
      return this.$store.getters.isAuthenticated;
    }
  },
  methods: {
    logout () {
      store.dispatch('logout')
      router.push({name: 'login'})
    }
  }
}
</script>
