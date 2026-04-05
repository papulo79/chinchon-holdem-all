import { useState } from 'react'
import useGameStore from '../store/gameStore.js'

export default function Lobby({ sendMessage }) {
  const {
    roomCode, players, hostId, playerId, timerSeconds, wins,
    rematchVotes, rematchNeeded, myRematchVoted, markMyRematchVoted,
    roomStatus,
  } = useGameStore()

  const [copied, setCopied] = useState(false)

  const isHost = playerId === hostId
  const playerList = Object.values(players)
  const canStart = playerList.length >= 2

  const handleCopy = () => {
    navigator.clipboard.writeText(roomCode || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleStart = () => {
    sendMessage({ type: 'start_game' })
  }

  const handleRematch = () => {
    sendMessage({ type: 'vote_rematch' })
    useGameStore.getState().markMyRematchVoted()
  }

  const hasWins = Object.keys(wins || {}).length > 0

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Room code */}
        <div className="bg-gray-800 rounded-2xl p-6 text-center shadow-2xl">
          <p className="text-gray-400 text-sm mb-2">Código de sala</p>
          <button
            onClick={handleCopy}
            className="font-mono text-5xl font-bold text-indigo-400 hover:text-indigo-300
                       tracking-widest transition-colors"
            title="Copiar código"
          >
            {roomCode}
          </button>
          <p className="text-gray-500 text-xs mt-2">
            {copied ? '¡Copiado!' : 'Toca para copiar'}
          </p>
          <p className="text-gray-400 text-sm mt-3">
            Comparte este código con tus amigos para que se unan
          </p>
        </div>

        {/* Players list */}
        <div className="bg-gray-800 rounded-2xl p-6 shadow-2xl">
          <h2 className="text-gray-300 font-semibold mb-4">
            Jugadores ({playerList.length}/4)
          </h2>
          <ul className="space-y-2">
            {playerList.map(p => (
              <li key={p.id} className="flex items-center gap-3">
                <span className={`w-2 h-2 rounded-full ${p.connected ? 'bg-green-400' : 'bg-gray-500'}`} />
                <span className={`flex-1 ${p.id === playerId ? 'text-white font-semibold' : 'text-gray-300'}`}>
                  {p.name}
                  {p.id === playerId && <span className="text-indigo-400 text-xs ml-1">(tú)</span>}
                  {p.id === hostId && <span className="text-yellow-400 text-xs ml-1">★ Host</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Wins history */}
        {hasWins && (
          <div className="bg-gray-800 rounded-2xl p-4 shadow-2xl">
            <h3 className="text-gray-400 text-sm font-semibold mb-3">Historial de victorias</h3>
            <div className="flex gap-4 flex-wrap">
              {Object.entries(wins).map(([name, count]) => (
                <div key={name} className="text-center">
                  <div className="text-yellow-400 text-xl font-bold">{count}</div>
                  <div className="text-gray-400 text-xs">{name}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timer info */}
        <div className="text-center text-gray-500 text-sm">
          Tiempo por mano: <span className="text-gray-300">{timerSeconds}s</span>
        </div>

        {/* Actions */}
        {roomStatus === 'game_over' ? (
          /* Rematch section */
          <div className="bg-gray-800 rounded-2xl p-6 text-center shadow-2xl">
            <p className="text-gray-300 mb-2">
              Votos de revancha: <span className="text-white font-bold">{rematchVotes}/{rematchNeeded}</span>
            </p>
            <button
              className="btn-success w-full"
              onClick={handleRematch}
              disabled={myRematchVoted}
            >
              {myRematchVoted ? '¡Votaste por revancha!' : 'Jugar revancha'}
            </button>
          </div>
        ) : isHost ? (
          <div className="space-y-2">
            {!canStart && (
              <p className="text-center text-yellow-500 text-sm">
                Se necesitan al menos 2 jugadores para iniciar
              </p>
            )}
            <button
              className="btn-primary w-full py-3 text-lg"
              onClick={handleStart}
              disabled={!canStart}
            >
              Iniciar partida
            </button>
          </div>
        ) : (
          <p className="text-center text-gray-400">
            Esperando que el host inicie la partida...
          </p>
        )}
      </div>
    </div>
  )
}
