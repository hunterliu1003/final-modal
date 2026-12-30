<script lang="ts">
  import { hunt, mysteries } from './demo'
</script>

<div class="story">
  <ol>
    {#each hunt as { title, text } (title)}
      <li>
        <h3 class="work-title">{title}</h3>
        <p>{text}</p>
      </li>
    {/each}
  </ol>
  {#each mysteries as { title, text } (title)}
    <div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  {/each}
</div>
