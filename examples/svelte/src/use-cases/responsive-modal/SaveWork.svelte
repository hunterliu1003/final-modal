<script lang="ts">
  import type { List } from './demo'
  import { tick, untrack } from 'svelte'
  import { artImage } from '../../art'

  const { lists = $bindable(), work }: { lists: List[], work: string } = $props()

  const oldCount = untrack(() => lists.length)

  const checkboxes = $state<HTMLInputElement[]>([])
  let input: HTMLInputElement
  let name = $state('')

  function save(list: List, checked: boolean) {
    list.works = checked ? [...list.works, work] : list.works.filter(other => other !== work)
  }

  async function add(event: SubmitEvent) {
    event.preventDefault()
    const newName = name.trim()
    name = ''
    if (!newName) {
      input.focus()
      return
    }
    lists.push({ id: lists.length, name: newName, works: [work] })
    await tick()
    /** Tells a screen reader what happened, and puts the keyboard of a phone away. */
    checkboxes.at(-1)!.focus()
  }
</script>

<div class="save">
  {#each lists as list, index (list.id)}
    <label class={['save__list', index >= oldCount && 'save__list--new']}>
      <img src={artImage(list.works[0] ?? work)} alt="">
      <span>
        {list.name}
        <span class="muted">{list.works.length} {list.works.length === 1 ? 'work' : 'works'}</span>
      </span>
      <input
        bind:this={checkboxes[index]}
        bind:checked={() => list.works.includes(work), checked => save(list, checked)}
        type="checkbox"
        class="checkbox icon--check"
      >
    </label>
  {/each}
  <form class="save__new" onsubmit={add}>
    <input bind:this={input} bind:value={name} aria-label="New list" placeholder="New list" autocomplete="off" enterkeyhint="done">
    <button class="button">Add</button>
  </form>
</div>
