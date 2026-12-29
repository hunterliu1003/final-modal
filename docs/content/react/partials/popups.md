| Library | In a modal |
|---|---|
| Radix UI, shadcn/ui | Leave out `<Select.Portal>`, `<DropdownMenu.Portal>` or `<Popover.Portal>` |
| MUI | `MenuProps={{ disablePortal: true }}` on `<Select>` |
| Headless UI | Leave out `anchor` |
| React Aria Components | The select works as it is |
