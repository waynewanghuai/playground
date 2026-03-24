import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import MemoListPage from './pages/MemoListPage'
import MemoDetailPage from './pages/MemoDetailPage'
import MemoCreatePage from './pages/MemoCreatePage'
import MemoEditPage from './pages/MemoEditPage'
import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/memos" replace />} />
          <Route path="/memos" element={<MemoListPage />} />
          <Route path="/memos/new" element={<MemoCreatePage />} />
          <Route path="/memos/:id" element={<MemoDetailPage />} />
          <Route path="/memos/:id/edit" element={<MemoEditPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
