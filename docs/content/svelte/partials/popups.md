| Library | In a modal |
|---|---|
| Bits UI | Leave out `<Select.Portal>`, `<DropdownMenu.Portal>` or `<Popover.Portal>` |
| shadcn-svelte | `portalProps={{ disabled: true }}` on `<Select.Content>`, `<DropdownMenu.Content>` or `<Popover.Content>` |
| Melt UI | `portal: null` |
| svelte-select | It works as it is |
| Flowbite Svelte | Its menus and popovers work as they are, but `Esc` closes the modal with them |
