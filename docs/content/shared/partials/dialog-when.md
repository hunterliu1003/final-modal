## When to use it

`$[modal]` is the one to customize, and the default. Use `$[dialog]` when you want what the browser gives a dialog: it sits above everything whatever its z-index, the page behind it is inert, and on Android the back gesture closes it. Simple questions and forms are a good fit.

That comes with limits:

- Nothing outside of it can be used while it is open. A dropdown, a date picker or a toast that another library puts into the body shows behind it, and cannot be clicked: have the library render it in the dialog, [as in a modal](/get-started/guide/accessibility#popups-of-other-libraries). <!-- except web -->A `$[modal]` that opens over a dialog is moved into it for you.<!-- only react --> Close the modal first: its content starts anew when the dialog closes before it, and what was typed there is gone.<!-- /only --><!-- /except --><!-- only web -->Write a `<final-modal>` that opens over a dialog into that dialog. One of `createModal()` goes there by itself.<!-- /only -->
- It covers the whole screen, and cannot be kept inside a container.
- It is never part of the first paint: it opens once your scripts run.
