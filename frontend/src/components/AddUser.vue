<template>
  <button type="button" class="cursor-pointer rounded-md border border-black/15 px-3 py-2 dark:border-white/15" @click="openModal()">Add User</button>

  <dialog ref="modal" class="w-full max-w-md rounded-card border border-black/10 bg-white p-3 text-black dark:border-white/10 dark:bg-panel dark:text-white" aria-labelledby="exampleModalLabel" aria-hidden="true">
    <div class="flex items-center justify-between gap-2">
      <h5 class="font-semibold" id="exampleModalLabel">Add user</h5>
      <button type="button" class="cursor-pointer rounded-md border border-black/15 px-3 py-2 dark:border-white/15" @click="$refs.modal.close()" aria-label="Close">×</button>
    </div>
    <form @submit="addUser">
      <div class="flex flex-col gap-3">
        <div class="flex flex-col gap-1">
          <label for="usernameInput">Username</label>
          <input type="text" class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" id="usernameInput" aria-describedby="usernameHelp" v-model="username">
          <div id="usernameHelp" class="text-black/60 dark:text-white/60">Please enter a unique username</div>
        </div>
        <div class="flex flex-col gap-1">
          <label for="emailInput">Email address</label>
          <input type="email" class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" id="emailInput" aria-describedby="emailHelp" v-model="email">
          <div id="emailHelp" class="text-black/60 dark:text-white/60">Must be 8-20 characters long.</div>
        </div>
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" class="cursor-pointer rounded-md border border-black/15 px-3 py-2 dark:border-white/15" @click="$refs.modal.close()">Close</button>
        <button type="submit" class="rounded-md bg-accent px-3 py-2 text-white" @click="$refs.modal.close()">Submit</button>
      </div>
    </form>
  </dialog>
</template>

<script>
import api from "@/api";
export default {
  name: "AddUser",
  data() {
    return {
      username: '',
      email: ''
    }
  },
  props: {
    messages: Array,
  },
  methods: {
    openModal () {
      this.$refs.modal.showModal()
    },
    addUser() {
      let payload = {
        username: this.username,
        email: this.email
      }
      api.post('/api/users/', payload).then(response => {
        payload = {
          username: response.data.username
        }
        api.patch('/api/users/' + response.data.id + '/reset_password/', payload).then(response2 => {
          this.$emit('add-message', {
            color: 'success',
            text: 'New user "' + response.data.username + '" created with password "' + response2.data.password + '".'
          })
          this.$emit('user-added')
        })
      }).catch(err => {
        this.$emit('add-message', {
          color: 'danger',
          text: 'Cannot create user "' + this.username + '" with error "' + (err.response.data.username? err.response.data.username: err.response.data.email) + '".'
        })
      })
    }
  },
  emits: ['user-added', 'add-message']
}
</script>
