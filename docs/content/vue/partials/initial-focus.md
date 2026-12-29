```vue-html
<VueFinalModal v-model="show" :focus-trap="{ initialFocus: '#keep' }">
  <h2>Delete the collection?</h2>
  <button id="keep" @click="show = false">
    Keep it
  </button>
  <button @click="remove">
    Delete
  </button>
</VueFinalModal>
```
