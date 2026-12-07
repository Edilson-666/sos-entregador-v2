import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import { applyThemePreference, getLocalTheme } from "@/lib/theme";

// Tema inicial (fallback local — cobre telas pré-login). O ThemeProvider
// assume o controle após carregar a preferência salva na conta do usuário.
applyThemePreference(getLocalTheme());

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)