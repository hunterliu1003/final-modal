## Write it into the HTML

It takes no JavaScript on the server, so this works with every language and every static site:

```html
<final-modal open class="center" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
  <div class="card">
    <h2 id="welcome-title">Welcome back</h2>
    <p>Your tickets for Friday are ready.</p>
  </div>
</final-modal>
```

- Link the stylesheet in the `<head>`: it shows the modal until the script has run.
- `role` and `aria-modal` are for that time too. Later the modal writes them itself.
- A listener for `beforeopen` has to be there before the elements are defined.

## When the address opens it

An address such as `/works/irises` can show the list with a modal over it. The server sends that page with the modal open. When somebody comes from the list, a script catches the click with the [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API), fetches the work and opens the modal over the list that is there. The [artwork page](/use-cases/artwork-page) is a whole site in Astro that does this, and its links work without JavaScript as well.
