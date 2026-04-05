import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore.js'

export default function Home() {
  const navigate = useNavigate()
  const { setIdentity, setRoomCode } = useGameStore()

  const [playerName, setPlayerName] = useState('')
  const [mode, setMode] = useState(null) // null | 'create' | 'join'
  const [roomCode, setRoomCodeInput] = useState('')
  const [timerSeconds, setTimerSeconds] = useState(30)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Restore identity from localStorage
  const storedName = localStorage.getItem('chinchon_name') || ''
  const [name, setName] = useState(storedName)

  const handleCreate = async () => {
    if (!name.trim()) { setError('Ingresa tu nombre'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_name: name.trim(), timer_seconds: timerSeconds }),
      })
      if (!res.ok) throw new Error('Error al crear la sala')
      const data = await res.json()
      localStorage.setItem('chinchon_name', name.trim())
      localStorage.setItem('chinchon_player_id', data.player_id)
      localStorage.setItem('chinchon_room_code', data.room_code)
      setIdentity(data.player_id, name.trim())
      setRoomCode(data.room_code)
      navigate(`/room/${data.room_code}`)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async () => {
    if (!name.trim()) { setError('Ingresa tu nombre'); return }
    if (!roomCode.trim()) { setError('Ingresa el código de sala'); return }
    setLoading(true)
    setError('')
    const code = roomCode.trim().toUpperCase()
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_name: name.trim() }),
      })
      if (res.status === 404) throw new Error('Sala no encontrada')
      if (res.status === 400) {
        const d = await res.json()
        throw new Error(d.detail || 'Error al unirse')
      }
      if (!res.ok) throw new Error('Error al unirse a la sala')
      const data = await res.json()
      localStorage.setItem('chinchon_name', name.trim())
      localStorage.setItem('chinchon_player_id', data.player_id)
      localStorage.setItem('chinchon_room_code', code)
      setIdentity(data.player_id, name.trim())
      setRoomCode(code)
      navigate(`/room/${code}`)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="text-6xl mb-3">🃏</div>
          <h1 className="text-4xl font-bold text-white mb-1">Chinchón</h1>
          <p className="text-gray-400 text-lg">Americano Multijugador</p>
        </div>

        {/* Card */}
        <div className="bg-gray-800 rounded-2xl p-6 shadow-2xl">
          {/* Name input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-1">Tu nombre</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ej: Pepe"
              maxLength={20}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2
                         text-white placeholder-gray-400 focus:outline-none focus:ring-2
                         focus:ring-indigo-500"
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  if (mode === 'create') handleCreate()
                  else if (mode === 'join') handleJoin()
                }
              }}
            />
          </div>

          {/* Mode buttons */}
          {!mode && (
            <div className="flex gap-3">
              <button
                className="btn-primary flex-1 text-center"
                onClick={() => setMode('create')}
              >
                Crear sala
              </button>
              <button
                className="btn-secondary flex-1 text-center"
                onClick={() => setMode('join')}
              >
                Unirse a sala
              </button>
            </div>
          )}

          {/* Create mode */}
          {mode === 'create' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Tiempo por mano (segundos)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={10}
                    max={120}
                    step={5}
                    value={timerSeconds}
                    onChange={e => setTimerSeconds(Number(e.target.value))}
                    className="flex-1 accent-indigo-500"
                  />
                  <span className="text-white font-mono w-10 text-right">{timerSeconds}s</span>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  className="btn-secondary flex-1"
                  onClick={() => setMode(null)}
                  disabled={loading}
                >
                  Volver
                </button>
                <button
                  className="btn-primary flex-1"
                  onClick={handleCreate}
                  disabled={loading}
                >
                  {loading ? 'Creando...' : 'Crear sala'}
                </button>
              </div>
            </div>
          )}

          {/* Join mode */}
          {mode === 'join' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Código de sala
                </label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={e => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="Ej: ABC123"
                  maxLength={6}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2
                             text-white placeholder-gray-400 focus:outline-none focus:ring-2
                             focus:ring-indigo-500 font-mono text-lg tracking-widest text-center uppercase"
                  onKeyDown={e => { if (e.key === 'Enter') handleJoin() }}
                />
              </div>
              <div className="flex gap-3">
                <button
                  className="btn-secondary flex-1"
                  onClick={() => setMode(null)}
                  disabled={loading}
                >
                  Volver
                </button>
                <button
                  className="btn-primary flex-1"
                  onClick={handleJoin}
                  disabled={loading}
                >
                  {loading ? 'Uniéndose...' : 'Unirse'}
                </button>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-4 p-3 bg-red-900/50 border border-red-500 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Rules hint */}
        <div className="mt-6 text-center text-gray-500 text-xs">
          Baraja española · 2-4 jugadores · Combinaciones simultáneas
        </div>
      </div>
    </div>
  )
}
