import process from 'node:process'
import adapterAuto from '@sveltejs/adapter-auto'
import adapterStatic from '@sveltejs/adapter-static'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [
    sveltekit({
      adapter: mode === 'static' ? adapterStatic({ pages: 'dist', fallback: '404.html' }) : adapterAuto(),
      /** With the styles in a file, Chrome at times draws a button in its own gray first, and fades from there. */
      inlineStyleThreshold: Infinity,
      paths: {
        base: process.env.BASE_PATH as `/${string}`,
        /** The static pages are built for addresses with a slash at the end, and open without it: relative links would lead elsewhere. */
        relative: false,
      },
    }),
  ],
}))
