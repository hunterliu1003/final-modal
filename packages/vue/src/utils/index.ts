import type { Component } from 'vue'
import type { TemplateAttrs } from 'vue-use-template'
import type { ModalTemplate } from '~/types'

export function arrayMoveItemToLast<T>(arr: T[], item: T) {
  arrayRemoveItem(arr, item)
  arr.push(item)
}

export function arrayRemoveItem<T>(arr: T[], item: T) {
  const index = arr.indexOf(item)
  if (index !== -1)
    arr.splice(index, 1)
}

/**
 * A type helper to define a modal template
 */
export function defineModal<T extends Component, K extends keyof TemplateAttrs<T> = never>(template: ModalTemplate<T, K>) {
  return template
}
