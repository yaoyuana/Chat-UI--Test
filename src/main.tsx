import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { installMockChatFetch } from './mock/installMockFetch'
import App from './App'
import './index.css'

installMockChatFetch()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
