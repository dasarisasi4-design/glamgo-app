import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles.css'
// Inside the Android app the pages are served from local files, so use hash URLs there.
const Router = window.Capacitor?.isNativePlatform?.() ? HashRouter : BrowserRouter
createRoot(document.getElementById('root')).render(<Router><App /></Router>)
