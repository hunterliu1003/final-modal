import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import '@final-modal/react/style.css'
import './fonts.css'
import './theme.css'
import './icons.css'

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
