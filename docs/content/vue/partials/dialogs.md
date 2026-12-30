```vue
<DialogContent @escape-key-down="event => open && event.preventDefault()">
  <button type="button" @click="open = true">Delete</button>

  <VueFinalModal v-model="open" :teleport-to="false">
    …
  </VueFinalModal>
</DialogContent>
```

A `transform` or `translate` on the dialog confines the modal to it, and shadcn-vue centers its dialog that way. These classes center it without:

```vue
<DialogContent class="inset-0 m-auto h-fit translate-none">
```
