import type { Component } from 'svelte'

/** A page of its own around the component of the story. Storybook expects the args of the story to be its props. */
export const show = (Component: Component<any>, props: any) => ({ Component, props })
