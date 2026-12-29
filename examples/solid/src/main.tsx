import { render } from '@solidjs/web'
import { App } from './App'
import '@final-modal/solid/style.css'
import '@fontsource-variable/hanken-grotesk'
import '@fontsource-variable/newsreader/standard-italic.css'
import './theme.css'
import './icons.css'

render(() => <App />, document.getElementById('app')!)
