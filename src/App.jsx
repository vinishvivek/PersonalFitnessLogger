// src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import FoodLog from './pages/FoodLog'
import Workout from './pages/Workout'
import BodyStats from './pages/BodyStats'
import Settings from './pages/Settings'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="food"      element={<FoodLog />} />
        <Route path="workout"   element={<Workout />} />
        <Route path="body"      element={<BodyStats />} />
        <Route path="settings"  element={<Settings />} />
      </Route>
    </Routes>
  )
}