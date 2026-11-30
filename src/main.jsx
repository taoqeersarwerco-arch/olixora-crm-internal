import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './layers.css'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import { Theme } from '@astryxdesign/core/theme'
import { themes, defaultThemeSlug } from './astryx-themes'
import './index.css'
import App from './App.jsx'
import { CRMProvider } from './Store.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <CRMProvider>
        <App />
      </CRMProvider>
    </Theme>
  </StrictMode>,
)
