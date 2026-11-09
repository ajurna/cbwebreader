<template>
  <h1 class="p-3 font-semibold">Create your admin account.</h1>
  <form @submit="saveForm" class="rounded-card border border-black/10 bg-white p-3 flex flex-col gap-3 dark:border-white/10 dark:bg-panel">
    <label class="block mb-1 text-sm">Username</label>
    <input class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" type="text" v-model="username" />

    <label class="block mb-1 text-sm">Email address</label>
    <input class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" type="email" v-model="email">

    <label class="block mb-1 text-sm">Password</label>
    <input class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" type="password" v-model="password">

    <label class="block mb-1 text-sm">Confirm Password</label>
    <input class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" type="password" v-model="confirm_password">

    <button class="rounded-md bg-accent px-3 py-2 text-white mt-2" type="submit">Save</button>
  </form>
</template>

<script>
import axios from "axios";
import router from "@/router";

export default {
  name: "InitialSetup",
  data () {
    return {
      username: '',
      email: '',
      password: '',
      confirm_password: ''
    }
  },
  methods: {
    saveForm() {
      if (this.password === this.confirm_password) {
        let payload = {
          username: this.username,
          email: this.email,
          password: this.password
        }
        axios.post('/api/initial_setup/create_user/', payload).then(() => {
          router.push({'name': 'home'})
        })
      }
    }
  }
}
</script>
