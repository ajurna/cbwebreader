<template>
  <div class="rounded-card border border-black/10 bg-white p-3 dark:border-white/10 dark:bg-panel">
    <form @submit="saveForm" class="flex flex-col gap-3">
      <label class="block mb-1 text-sm">Username</label>
      <input class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" readonly="" type="text" v-model="username" />

      <label class="block mb-1 text-sm">Email address</label>
      <input placeholder="" class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" type="email" v-model="email"/>

      <label class="block mb-1 text-sm">Classification</label>
      <select aria-label="Default select example" class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" v-model="classification">
        <option v-for="class_opt in [...this.$store.state.classifications]" :key="class_opt.value" :value="class_opt.value">{{class_opt.label}}</option>
      </select>

      <div class="flex flex-wrap items-center gap-2 mt-2">
        <button type="submit" class="rounded-md bg-accent px-3 py-2 text-white">Save</button>
        <confirm-button label="Reset Password" :action="resetPassword" />
        <confirm-button label="Delete User" :action="deleteUser" />
      </div>
    </form>
  </div>
</template>

<script>

import api from "@/api";
import ConfirmButton from "@/components/ConfirmButton";
import router from "@/router";

export default {
  name: "UserEdit",
  components: {ConfirmButton},
  data () {
    return {
      username: '',
      email: '',
      classification: '0',
      new_password: null,
    }
  },
  props: {
    user: Object,
  },
  methods: {
    saveForm () {
      if (this.email !== this.user.email){
        let payload = {
          username: this.username,
          email: this.email
        }
        api.patch('/api/users/'+ this.user.id + '/', payload).then(response => {
          this.$emit('add-message',{
            color: 'success',
            text: 'Email address now set to "' + response.data.email + '"'
          })
        })
      }
      if (this.classification !== this.user.classification.toString()){
        let payload = {
          username: this.username,
          classification: this.classification
        }
        api.patch('/api/users/' + this.user.id + '/set_classification/', payload).then(response => {
          this.$emit('add-message', {
            color: 'success',
            text: 'Classification Limit now set to "' + this.$store.state.classifications.find(i => i.value === response.data.classification.toString()).label + '"'
          })
        })
      }
    },
    resetPassword() {
      let payload = {
        username: this.username
      }
      api.patch('/api/users/' + this.user.id + '/reset_password/', payload).then(response => {
        this.$emit('add-message', {
          color: 'success',
          text: 'Password reset with new password "' + response.data.password + '"'
        })
        this.new_password = response.data.password
      })
    },
    deleteUser() {
      api.delete('/api/users/' + this.user.id + '/').then(() => {
        this.$emit('add-message', {
          color: 'danger',
          text: 'User "' + this.username + '" has been deleted.'
        })
        router.push({name: 'user'})
      })
    }
  },
  beforeUnmount() {
    this.new_password = null
  },
  mounted() {
    this.username = this.user.username
    this.email = this.user.email
    this.classification = this.user.classification.toString()
  }
}
</script>
