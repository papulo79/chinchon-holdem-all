import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import GameRoom from './pages/GameRoom.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/room/:code" element={<GameRoom />} />
    </Routes>
  )
}
