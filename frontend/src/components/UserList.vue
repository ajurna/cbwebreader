<template>
  <div class="rounded-card border border-black/10 bg-white p-3 dark:border-white/10 dark:bg-panel">
    <table class="w-full border-collapse text-sm [&_th]:p-2 [&_th]:text-left [&_td]:p-2 [&_tbody_tr]:border-b [&_tbody_tr]:border-black/10 [&_tbody_tr]:last:border-b-0 dark:[&_tbody_tr]:border-white/10">
      <caption class="mb-2 text-black/60 dark:text-white/60">User list</caption>
      <thead>
        <tr class="text-xs font-semibold uppercase text-black/60 dark:text-white/60">
          <th scope="col">#</th>
          <th scope="col">Username</th>
          <th scope="col">Email</th>
          <th scope="col">Superuser</th>
          <th scope="col">Classification</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="item in users" :key="item.id">
          <tr>
            <th scope="row">{{ item.id }}</th>
            <td><router-link class="text-accent" :to="{'name': 'user', params: { userid: item.id }}">{{ item.username }}</router-link></td>
            <td>{{ item.email }}</td>
            <td>{{ item.is_superuser }}</td>
            <td><span class="rounded-card bg-black/5 px-2 py-1 dark:bg-white/10">{{ this.$store.state.classifications.find(i => i.value === item.classification.toString()).label }}</span></td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script>
export default {
  name: "UserList",
  props: {
    users: Object
  }
}
</script>
