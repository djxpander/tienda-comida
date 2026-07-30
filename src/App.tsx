import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Admin from './Admin'
import Store from './Store'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Store />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
