<template>
  <div class="flex flex-col gap-2 rounded-card border border-black/10 bg-white p-2 dark:border-white/10 dark:bg-panel">
    <div class="relative cursor-pointer" @click="$router.push((data.type === 'Directory' ? {'name': 'browse', params: { selector: data.selector }} : {'name': 'read', params: { selector: data.selector }}))">
      <img :src="thumbnail" :alt="data.title" class="aspect-[2/3] w-full rounded-md object-cover">
      <span class="absolute left-2 top-2 rounded-full bg-accent px-2 py-1 text-xs font-semibold text-white" v-if="this.unread > 0 && data.type === 'Directory'">{{ this.unread }}</span>
      <span class="absolute right-2 top-2 rounded-full bg-amber-300 px-2 py-1 text-xs font-semibold text-black" v-if="card_type === 'Directory'" >{{ this.$store.state.classifications.find(i => i.value === classification).label }}</span>
      <h5 class="absolute inset-x-0 bottom-0 break-words bg-gradient-to-t from-black/85 to-transparent p-2 text-base font-semibold [text-shadow:.2rem_.2rem_.3rem_black]">
        <router-link :to="(data.type === 'Directory' ? {'name': 'browse', params: { selector: data.selector }} : {'name': 'read', params: { selector: data.selector }})" class="text-white no-underline">{{ data.title }}</router-link>
      </h5>
      <small class="break-words text-black/60 dark:text-white/60" v-if="details">{{ details }}</small>
    </div>
    <div class="relative h-2 rounded-full bg-black/10 dark:bg-white/15" role="progressbar" aria-label="Reading progress" :aria-valuenow="progressPercentCalc" aria-valuemin="0" aria-valuemax="100">
      <div class="h-full rounded-full bg-accent" :style="'width: '+ progressPercentCalc +'%;'"></div>
      <small class="absolute inset-0 grid place-items-center text-[11px] text-black/70 dark:text-white/70">{{ progressCalc }} / {{data.total}}</small>
    </div>
    <div class="flex gap-1" role="group" aria-label="Card actions">
      <button type="button" class="rounded-md bg-accent p-2 text-white" @click="updateComic('mark_unread')" title="Mark un-read"><font-awesome-icon icon='book' /></button>
      <button type="button" class="rounded-md bg-accent p-2 text-white" @click="updateComic('mark_read')" ><font-awesome-icon icon='book-open' /></button>
      <details class="relative">
        <summary class="flex cursor-pointer items-center gap-2 rounded-md border border-black/15 px-3 py-2 dark:border-white/15" aria-expanded="false">
          <font-awesome-icon icon='edit' />
        </summary>
        <ul class="absolute left-0 top-full z-10 rounded-card border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-panel">
          <li><a class="flex cursor-pointer items-center gap-2 px-2 py-1" @click="updateComic('mark_unread')"><font-awesome-icon icon='book' /> Mark Un-read</a></li>
          <li><a class="flex cursor-pointer items-center gap-2 px-2 py-1" @click="updateComic('mark_read')"><font-awesome-icon icon='book-open' /> Mark read</a></li>
          <li><a class="flex cursor-pointer items-center gap-2 px-2 py-1" v-if="data.type === 'ComicBook'" @click="$emit('markPreviousRead', data.selector)"><font-awesome-icon icon='book' /><font-awesome-icon icon='turn-up' />Mark previous comics read</a></li>
          <li><a class="flex cursor-pointer items-center gap-2 px-2 py-1" v-if="data.type === 'Directory'" @click="openModal()"><font-awesome-icon icon='edit' />Edit comic</a></li>
        </ul>
      </details>
    </div>
  </div>

  <dialog ref="modal" class="w-full max-w-md rounded-card border border-black/10 bg-white p-3 text-black dark:border-white/10 dark:bg-panel dark:text-white" :aria-labelledby="data.selector+'-label'" aria-hidden="true">
    <div class="flex items-center justify-between gap-2">
      <h5 class="font-semibold" :id="data.selector+'-label'">{{ data.title }}</h5>
      <button type="button" class="cursor-pointer rounded-md border border-black/15 px-3 py-2 dark:border-white/15" @click="$refs.modal.close()" aria-label="Close">×</button>
    </div>
    <form @submit="updateDirectory">
      <div class="flex flex-col gap-3">
        <div class="flex flex-col gap-1">
          <label :for="data.selector+'-classification'">Classification</label>
          <select class="rounded-card border border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-panel" :id="data.selector+'-classification'" v-model="new_classification">
            <option v-for="class_options in [...this.$store.state.classifications]" :key="class_options.value" :value="class_options.value">{{class_options.label}}</option>
          </select>
        </div>
        <div class="flex items-center gap-1">
          <input class="size-4 accent-accent" type="checkbox" value="" :id="data.selector+'-recursive'" v-model="recursive">
          <label :for="data.selector+'-recursive'">Recursive</label>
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
import {useToast} from "vue-toast-notification";
import api from "@/api";

export default {
  name: "ComicCard",
  components: {
  },
  props: {
    data: Object
  },
  data () {
    return {
      thumbnail: '/static/img/placeholder.png',
      unread: 0,
      progress: 0,
      classification: '0',
      new_classification: '0',
      card_type: '',
      editDirectoryVisible: false,
      recursive: true
    }},
  methods: {
    openModal () {
      this.$refs.modal.showModal()
    },
    updateThumbnail () {
      api.get('/api/generate_thumbnail/' + this.data.selector + '/')
        .then((response) => {
          if (response.data.thumbnail) {
            this.$emit('updateThumbnail', response.data)
            this.thumbnail = response.data.thumbnail
          }
        }).catch(() => {
          useToast().error('Error Generating Thumbnail: ' + this.data.title, {position:'top'});
        })
    },
    updateComic(action){
      let payload = { selectors: [this.data.selector] }
      api.put('/api/action/' + action +'/', payload).then(() => {
        this.$emit('updateComicList')
      }).catch(() => {
        useToast().error('action: ' + action + ' Failed', {position:'top'});
      })
    },
    updateDirectory() {
      let payload = {
        selector: this.data.selector,
        classification: ~~this.new_classification
      }
      if (this.recursive){
        api.put('/api/directory/' + this.data.selector + '/', payload).then(response => {
          this.classification = response.data[0].classification.toString()
          useToast().success('Change classification of ' + this.data.title + ' to "' + this.$store.state.classifications.find(i => i.value === this.classification).label + '"', {position:'top'});
          this.editDirectoryVisible = false
        })
      } else {
        api.patch('/api/directory/' + this.data.selector + '/', payload).then(response => {
          this.classification = response.data.classification.toString()
          useToast().success('Change classification of ' + this.data.title + ' to "' + this.$store.state.classifications.find(i => i.value === this.classification).label + '"', {position:'top'});
          this.editDirectoryVisible = false
        })
      }

    }
  },
  mounted () {
    if (this.data.thumbnail) {
      this.thumbnail = this.data.thumbnail
    } else {
      this.updateThumbnail()
    }
    this.unread = this.data.total - this.data.progress
    this.classification = this.data.classification.toString()
    this.new_classification = this.classification
    this.card_type = this.data.type
  },
  beforeUpdate() {
    this.unread = this.data.total - this.data.progress
  },
  emits: ['updateComicList', 'markPreviousRead', 'updateThumbnail'],
  computed: {
    progressCalc () {
      if (this.data.type === 'ComicBook'){
        return (this.data.unread ? 0 : this.data.progress)
      } else {
        return this.data.progress
      }
    },
    progressPercentCalc () {
      if (this.data.type === 'ComicBook') {
        return (this.data.unread ? 0 : this.data.progress / this.data.total * 100)
      } else {
        return this.data.progress / this.data.total * 100
      }
    },
    // ComicInfo fields, shown only when the archive has them. The card title already uses
    // the metadata title when there is one, so this line is the rest of the metadata.
    details () {
      const metadata = this.data.metadata || {}
      const parts = []
      if (metadata.series) {
        parts.push(metadata.issue ? `${metadata.series} #${metadata.issue}` : metadata.series)
      } else if (metadata.issue) {
        parts.push(`#${metadata.issue}`)
      }
      if (metadata.writer) parts.push(metadata.writer)
      if (metadata.artist) parts.push(metadata.artist)
      if (metadata.year) parts.push(String(metadata.year))
      return parts.join(' · ')
    }
  }
}
</script>
