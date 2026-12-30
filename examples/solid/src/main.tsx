import { render } from '@solidjs/web'
import { App } from './App'
import '@final-modal/solid/style.css'
import './fonts.css'
import './theme.css'
import './icons.css'

render(() => <App />, document.getElementById('app')!)
