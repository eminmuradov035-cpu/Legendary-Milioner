import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <ToastContainer
      position="top-center"
      theme="dark"
      autoClose={2800}
      hideProgressBar={false}
      closeOnClick
      pauseOnHover
    />
  </StrictMode>,
)
