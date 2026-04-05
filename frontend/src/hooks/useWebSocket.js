import { useEffect, useRef, useCallback, useState } from 'react'
import useGameStore from '../store/gameStore.js'

const WS_BASE = `ws://${window.location.hostname}:8000`

export default function useWebSocket(roomCode, playerId) {
  const wsRef = useRef(null)
  const reconnectTimeout = useRef(null)
  const mountedRef = useRef(true)
  const [connected, setConnected] = useState(false)

  const store = useGameStore()

  const {
    updateRoom,
    updateGame,
    updateHand,
    playerJoined,
    playerDisconnected,
    playerDecided,
    setMyDecision,
    setHandResult,
    startTimer,
    stopTimer,
    setRematchVote,
    resetGame,
  } = store

  const handleMessage = useCallback((event) => {
    let msg
    try {
      msg = JSON.parse(event.data)
    } catch {
      return
    }

    const { type } = msg

    if (type === 'room_state') {
      updateRoom(msg.room)
      // If going back to waiting (rematch accepted), reset game state
      if (msg.room.status === 'waiting') {
        resetGame()
      }
    } else if (type === 'game_state') {
      updateGame(msg.state)
    } else if (type === 'player_hand') {
      updateHand(msg.hand)
    } else if (type === 'hand_start') {
      stopTimer()
      // Reset decision state for new hand
      setMyDecision(null)
      useGameStore.setState({
        selectedHandCards: [],
        selectedCommunityCards: [],
        handResult: null,
        decisionsMade: [],
        handNumber: msg.hand_number,
      })
      startTimer(msg.timer_seconds)
    } else if (type === 'hand_result') {
      stopTimer()
      setHandResult(msg.result)
      // Auto-clear after 4.5s (server sleeps 5s)
      setTimeout(() => {
        useGameStore.getState().clearHandResult()
      }, 4500)
    } else if (type === 'game_over') {
      stopTimer()
      useGameStore.setState({
        handResult: null,
        roomStatus: 'game_over',
        rematchVotes: 0,
        rematchNeeded: Object.keys(useGameStore.getState().players).length,
        myRematchVoted: false,
      })
      // Store game over info temporarily so GameRoom can show it
      useGameStore.setState({ gameOverResult: msg.result, gameOverWins: msg.wins })
    } else if (type === 'player_joined') {
      playerJoined(msg.player)
    } else if (type === 'player_disconnected') {
      playerDisconnected(msg.player_id)
    } else if (type === 'player_decided') {
      playerDecided(msg.player_id)
    } else if (type === 'decision_ack') {
      if (msg.valid) {
        // Decision was accepted; the decision type is tracked separately
      } else {
        // Show error to user via store
        useGameStore.setState({ decisionError: msg.error })
        setTimeout(() => useGameStore.setState({ decisionError: null }), 4000)
      }
    } else if (type === 'rematch_vote') {
      const myId = useGameStore.getState().playerId
      setRematchVote(msg.votes, msg.total_needed, msg.player_id === myId ? true : undefined)
    } else if (type === 'error') {
      useGameStore.setState({ serverError: msg.message })
      setTimeout(() => useGameStore.setState({ serverError: null }), 4000)
    }
  }, [updateRoom, updateGame, updateHand, playerJoined, playerDisconnected,
      playerDecided, setMyDecision, setHandResult, startTimer, stopTimer,
      setRematchVote, resetGame])

  const connect = useCallback(() => {
    if (!roomCode || !playerId) return
    if (wsRef.current && wsRef.current.readyState < 2) return // already connecting/open

    const url = `${WS_BASE}/ws/${roomCode}/${playerId}`
    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onopen = () => {
      if (!mountedRef.current) { ws.close(); return }
      setConnected(true)
    }

    ws.onmessage = handleMessage

    ws.onclose = () => {
      setConnected(false)
      if (!mountedRef.current) return
      // Auto-reconnect after 2s
      reconnectTimeout.current = setTimeout(() => {
        if (mountedRef.current) connect()
      }, 2000)
    }

    ws.onerror = () => {
      ws.close()
    }
  }, [roomCode, playerId, handleMessage])

  const sendMessage = useCallback((msg) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg))
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    connect()
    return () => {
      mountedRef.current = false
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [connect])

  return { sendMessage, connected }
}
