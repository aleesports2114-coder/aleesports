import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import NotificationService from './services/NotificationService.js'

// Initialize push notification service (mirrors Flutter's NotificationService.init())
NotificationService.init();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
