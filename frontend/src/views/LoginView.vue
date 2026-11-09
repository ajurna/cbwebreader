<template>
  <div class="mx-auto max-w-md p-2">
    <div v-if="!initialSetupRequired">
      <div class="rounded-card border border-red-600/40 bg-red-100 p-3 text-red-900 dark:bg-red-950 dark:text-red-200" v-if="errorMessage">
        {{ errorMessage }}
      </div>
      <form class="flex flex-col gap-1" @submit="login" v-on:submit.prevent="onSubmit">
        <label class="block mb-1 text-sm" for="username">Username</label>
        <input id="username" placeholder="username" aria-describedby="loginFormControlInputHelpInline" class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel dark:text-white" type="text" v-model="username" />
        <div class="text-black/60 dark:text-white/60" id="loginFormControlInputHelpInline">Please enter your username</div>

        <label class="block mb-1 text-sm" for="password">password</label>
        <input id="password" placeholder="password" aria-describedby="loginFormControlInputHelpInline" class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel dark:text-white" type="password" v-model="password" />
        <div class="text-black/60 dark:text-white/60" id="loginFormControlInputHelpInline">Please enter your password</div>

        <button class="rounded-md bg-accent px-3 py-2 text-white mt-3" type="submit">Login</button>
      </form>
    </div>
    <initial-setup v-if="initialSetupRequired" />
  </div>
</template>

<script>
import InitialSetup from "@/components/InitialSetup";
import axios from "axios";

export default {
  name: "LoginView",
  components: {InitialSetup},
  data() {
    return {
      username: '',
      password: '',
      password_alert: false,
      initialSetupRequired: false,
      errorMessage: ''
    }
  },
  methods: {
    login () {
      this.$store.dispatch("obtainToken", {username: this.username, password: this.password})
    }
  },
  mounted() {
    // Check for error message in route query params
    if (this.$route.query.error) {
      this.errorMessage = this.$route.query.error;
    }

    // Check if initial setup is required
    axios.get('/api/initial_setup/required/').then(response => {
      if (response.data.required){
        this.initialSetupRequired = true
      }
    })
  },
  // Clear error message when route changes
  watch: {
    '$route'(to) {
      this.errorMessage = to.query.error || '';
    }
  }
}
</script>
