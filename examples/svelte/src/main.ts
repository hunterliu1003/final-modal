import { mount } from 'svelte'
import App from './App.svelte'
import '@final-modal/svelte/style.css'
import './fonts.css'
import './theme.css'
import './icons.css'

mount(App, { target: document.getElementById('app')! })
