/** First: the order of the imports is the order of their styles. */
import '@final-modal/solid/style.css'
import '@fontsource-variable/newsreader/standard.css'
import './fonts.css'
import './theme.css'
import './icons.css'
import { Router } from './router'

export default function App() {
  return <Router />
}
