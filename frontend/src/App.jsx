import React, { createContext, useMemo, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import './App.css'
import '@fontsource/roboto'
import HeaderBar from './components/Header'
import Dashboard from './components/Dashboard'
import GameEditForm from './components/GameEditForm'
import QuestionEditForm from './components/QuestionEditForm'
import Login from './pages/Login'
import Register from './pages/Register'
import JoinGame from './pages/JoinGame'
import PlayGame from './pages/PlayGame'
import AdminResults from './pages/AdminResults'

export const userContext = createContext(null)

function ProtectedRoute () {
  return localStorage.getItem('auth_token') ? <Outlet /> : <Navigate to="/login" replace />
}

function Layout () {
  return (
    <>
      <HeaderBar />
      <main className="page-shell">
        <Outlet />
      </main>
    </>
  )
}

function NotFound () {
  return <Navigate to="/" replace />
}

function App () {
  const [userToken, setUserToken] = useState(() => localStorage.getItem('auth_token'))
  const contextValue = useMemo(() => [userToken, setUserToken], [userToken])

  return (
    <userContext.Provider value={contextValue}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<JoinGame />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="player/join" element={<JoinGame />} />
            <Route path="player/join/:sessionId" element={<JoinGame />} />
            <Route path="player/play/:sessionId" element={<PlayGame />} />
            <Route element={<ProtectedRoute />}>
              <Route path="admin/dashboard" element={<Dashboard />} />
              <Route path="admin/edit/:gameId" element={<GameEditForm />} />
              <Route path="admin/edit/:gameId/question/:questionId" element={<QuestionEditForm />} />
              <Route path="admin/results/:sessionId" element={<AdminResults />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </userContext.Provider>
  )
}

export default App
