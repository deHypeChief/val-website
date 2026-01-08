import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Route, Routes } from 'react-router-dom'
import { BrowserRouter } from 'react-router-dom'
import "./assets/global.css"
import Home from './pages/users'
import UserLayout from './pages/users/layout'
import AdminLogin from './pages/admin/login'
import AdminPayments from './pages/admin/payments'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UserLayout />} >
          <Route index element={<Home />} />
        </Route>
        {/* Admin routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/payments" element={<AdminPayments />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
