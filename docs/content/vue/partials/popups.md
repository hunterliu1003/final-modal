| Library | In a modal |
|---|---|
| Reka UI, shadcn-vue | `<SelectPortal disabled>`, and the same for `<DropdownMenuPortal>` and `<PopoverPortal>` |
| Nuxt UI | `:portal="false"` |
| Element Plus, PrimeVue | Their selects leave the focus in the control, and work as they are |
| Naive UI | The select works as it is, but `Esc` closes the modal with it |
