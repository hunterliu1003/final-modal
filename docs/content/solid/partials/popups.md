| Library | In a modal |
|---|---|
| Kobalte | Leave out `<Select.Portal>`, `<DropdownMenu.Portal>` or `<Popover.Portal>` |
| Kobalte's combobox | The same, and `onMouseDown={event => event.preventDefault()}` on `<Combobox.Content>`: a press on an option would take the focus from the field, which closes the list |
| Ark UI 6 | Leave out the `<Portal>` |
