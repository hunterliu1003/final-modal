import { mount } from 'svelte'
import App from './App.svelte'
import '@final-modal/svelte/style.css'
import '@fontsource-variable/hanken-grotesk'
import '@fontsource-variable/newsreader/standard-italic.css'
import './theme.css'
import './icons.css'

mount(App, { target: document.getElementById('app')! })
