// src/index.js
// This is the very first file that runs
// It takes your React App and injects it into public/index.html

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

// Find the <div id="root"> in public/index.html
const root = ReactDOM.createRoot(document.getElementById('root'))

// Render your entire React app inside that div
root.render(
  <React.StrictMode>
    {/* StrictMode: helps catch bugs during development */}
    {/* It runs certain checks twice to warn you of problems */}
    {/* Has no effect in production */}
    <App />
  </React.StrictMode>
)