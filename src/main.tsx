import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// StrictMode fica desligado: o duplo-render do modo dev do React 18 conflita
// com o ciclo de vida interno do FullCalendar (usado na Agenda), causando
// "Class constructor ... cannot be invoked without 'new'" de forma intermitente.
ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
