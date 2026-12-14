import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { cache } from './api'
import { App, Boundary } from './App'
import './styles.css'
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <QueryClientProvider client={cache}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </Boundary>,
)
