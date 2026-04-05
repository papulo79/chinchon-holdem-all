import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import useGameStore from '../store/gameStore.js'
import useWebSocket from '../hooks/useWebSocket.js'
import Lobby from '../components/Lobby.jsx'
import GameBoard from '../components/GameBoard.jsx'

export default function GameRoom() {
  const { code } = useParams()
  const navigate = useNavigate()

  const { playerId, playerName, setIdentity, setRoomCode, roomStatus } = useGameStore()

  // Restore identity from localStorage if page was refreshed
  useEffect(() => {
    const storedId = localStorage.getItem('chinchon_player_id')
    const storedName = localStorage.getItem('chinchon_name')
    const storedCode = localStorage.getItem('chinchon_room_code')

    if (storedId && storedName) {
      setIdentity(storedId, storedName)
    } else {
      // No identity → back to home
      navigate('/')
      return
    }

    if (code) {
      setRoomCode(code.toUpperCase())
    }
  }, [code, navigate, setIdentity, setRoomCode])

  const currentPlayerId = playerId || localStorage.getItem('chinchon_player_id')
  const roomCode = code?.toUpperCase()

  const { sendMessage, connected } = useWebSocket(roomCode, currentPlayerId)

  if (!currentPlayerId) return null

  return (
    <div className="min-h-screen">
      {/* Connection indicator */}
      {!connected && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-yellow-600 text-white text-center py-1 text-sm">
          Reconectando...
        </div>
      )}

      {roomStatus === 'waiting' || roomStatus === null ? (
        <Lobby sendMessage={sendMessage} />
      ) : (
        <GameBoard sendMessage={sendMessage} />
      )}
    </div>
  )
}
