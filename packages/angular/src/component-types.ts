import type { EventEmitter, InputSignalWithTransform, ModelSignal, OutputRef } from '@angular/core'

type InputType<T> = T extends InputSignalWithTransform<any, infer Write> ? Write : never
/** `EventEmitter` first: its overloaded `subscribe()` makes `OutputRef<infer E>` infer `unknown`. */
type EventType<T> = T extends EventEmitter<infer E> ? E : T extends OutputRef<infer E> ? E : never

/** The signal inputs and models of a component by property name, but `open`: whether it is open is up to `open()` and `close()`. */
export type ComponentInputs<C> = {
  [K in keyof C as K extends 'open' ? never : C[K] extends InputSignalWithTransform<any, any> ? K : never]?: InputType<C[K]>
}

/** The outputs of a component by property name, and `<name>Change` for each of its models. */
export type ComponentOutputs<C> = {
  [K in keyof C as C[K] extends ModelSignal<any> ? `${K & string}Change` : C[K] extends OutputRef<any> ? K : never]?: (event: EventType<C[K]>) => void
}
