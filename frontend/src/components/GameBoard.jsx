import { useState } from 'react'
import useGameStore from '../store/gameStore.js'
import Card from './Card.jsx'
import DecisionPanel from './DecisionPanel.jsx'
import HandResult from './HandResult.jsx'
import Scoreboard from './Scoreboard.jsx'

export default function GameBoard({ sendMessage }) {
  const {
    roomCode,
    communityCards,
    myHand,
    handNumber,
    deckSize,
    decisionsMade,
    players,
    playerOrder,
    playerId,
    timerSeconds,
    timeLeft,
    phase,
    roomStatus,
    selectedHandCards,
    selectedCommunityCards,
    toggleHandCard,
    toggleCommunityCard,
    myDecision,
    handResult,
    wins,
    rematchVotes,
    rematchNeeded,
    myRematchVoted,
    gameOverResult,
    gameOverWins,
    serverError,
  } = useGameStore()

  const [showScoreboard, setShowScoreboard] = useState(false)

  const handleVoteRematch = () => {
    sendMessage({ type: 'vote_rematch' })
    useGameStore.getState().markMyRematchVoted()
  }

  const orderedPlayers = playerOrder.length
    ? playerOrder.map(id => players[id]).filter(Boolean)
    : Object.values(players)

  const timerPercent = timerSeconds > 0 ? (timeLeft / timerSeconds) * 100 : 0
  const timerColor = timeLeft <= 5 ? 'bg-red-500' : timeLeft <= 10 ? 'bg-yellow-500' : 'bg-green-500'

  // ── Game Over Screen ──────────────────────────────────────────────────────
  if (roomStatus === 'game_over' && gameOverResult) {
    const allWins = gameOverWins || {}
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          {/* Winner banner */}
          <div className="bg-gray-800 rounded-2xl p-8 text-center shadow-2xl border border-yellow-500/30">
            <div className="text-5xl mb-3">🏆</div>
            <h1 className="text-3xl font-bold text-yellow-400 mb-1">
              {gameOverResult.winner}
            </h1>
            <p className="text-gray-400">¡Ganó la partida!</p>
          </div>

          {/* Final scores */}
          <div className="bg-gray-800 rounded-2xl p-6 shadow-2xl">
            <h2 className="text-gray-300 font-semibold mb-4">Puntuación final</h2>
            <ul className="space-y-2">
              {gameOverResult.final_scores.map((entry, i) => (
                <li key={entry.name} className="flex items-center gap-3">
                  <span className={`text-lg font-bold w-6 text-center ${i === 0 ? 'text-yellow-400' : 'text-gray-500'}`}>
                    {i + 1}
                  </span>
                  <span className="flex-1 text-gray-200">{entry.name}</span>
                  <span className="text-white font-bold tabular-nums">{entry.score} pts</span>
                </li>
              ))}
            </ul>
          </div>

          {/* All-time wins */}
          {Object.keys(allWins).length > 0 && (
            <div className="bg-gray-800 rounded-2xl p-4 shadow-2xl">
              <h3 className="text-gray-400 text-sm font-semibold mb-3">Victorias acumuladas</h3>
              <div className="flex gap-4 flex-wrap">
                {Object.entries(allWins).map(([name, count]) => (
                  <div key={name} className="text-center">
                    <div className="text-yellow-400 text-xl font-bold">{count}</div>
                    <div className="text-gray-400 text-xs">{name}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rematch */}
          <div className="bg-gray-800 rounded-2xl p-6 text-center shadow-2xl">
            <p className="text-gray-300 mb-3">
              Votos de revancha:{' '}
              <span className="text-white font-bold">{rematchVotes}/{rematchNeeded || Object.keys(players).length}</span>
            </p>
            <button
              className="btn-success w-full py-3 text-lg"
              onClick={handleVoteRematch}
              disabled={myRematchVoted}
            >
              {myRematchVoted ? '¡Votaste por revancha!' : '🔄 Jugar revancha'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Main Game Board ───────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col max-w-2xl mx-auto p-3 gap-3">
      {/* Hand result overlay */}
      {handResult && <HandResult />}

      {/* Server error toast */}
      {serverError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-700 text-white px-4 py-2 rounded-lg shadow-lg text-sm">
          {serverError}
        </div>
      )}

      {/* ── Header ── */}
      <div className="flex items-center justify-between bg-gray-800 rounded-xl px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="text-gray-400 text-sm">Sala:</span>
          <span className="text-indigo-400 font-mono font-bold">{roomCode}</span>
        </div>

        <div className="relative">
          <button
            className="btn-secondary text-sm py-1 px-3"
            onClick={() => setShowScoreboard(s => !s)}
          >
            Puntos
          </button>
          {showScoreboard && <Scoreboard onClose={() => setShowScoreboard(false)} />}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-gray-400 text-sm">Mazo:</span>
          <span className="text-white font-bold">{deckSize}</span>
        </div>
      </div>

      {/* ── Community Cards ── */}
      <div className="bg-gray-800 rounded-xl p-4">
        <p className="text-gray-400 text-xs mb-2 text-center tracking-wide uppercase">
          Cartas comunitarias
        </p>
        <div className="flex justify-center gap-2 flex-wrap min-h-[88px] items-center">
          {communityCards.length === 0 ? (
            <p className="text-gray-600 text-sm">Esperando nueva mano...</p>
          ) : (
            communityCards.map(card => (
              <Card
                key={card.id}
                card={card}
                selected={selectedCommunityCards.includes(card.id)}
                onClick={() => !myDecision && toggleCommunityCard(card.id)}
                disabled={!!myDecision}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Hand Info + Timer ── */}
      <div className="bg-gray-800 rounded-xl px-4 py-3">
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-3">
            <span className="text-gray-400 text-sm">Mano #{handNumber}</span>
            {/* Players who decided */}
            <div className="flex gap-1">
              {orderedPlayers.map(p => p && (
                <div
                  key={p.id}
                  title={`${p.name}: ${decisionsMade.includes(p.id) ? 'decidió' : 'pensando...'}`}
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs border ${
                    decisionsMade.includes(p.id)
                      ? 'border-green-500 bg-green-900/40 text-green-400'
                      : 'border-gray-600 bg-gray-700 text-gray-500'
                  }`}
                >
                  {decisionsMade.includes(p.id) ? '✓' : '?'}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-sm font-mono font-bold ${timeLeft <= 5 ? 'text-red-400' : 'text-white'}`}>
              {timeLeft}s
            </span>
          </div>
        </div>

        {/* Timer bar */}
        <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full ${timerColor} transition-none rounded-full`}
            style={{ width: `${timerPercent}%`, transition: 'width 1s linear' }}
          />
        </div>
      </div>

      {/* ── My Hand ── */}
      <div className="bg-gray-800 rounded-xl p-4">
        <p className="text-gray-400 text-xs mb-2 text-center tracking-wide uppercase">
          Tu mano
        </p>
        <div className="flex justify-center gap-3 min-h-[88px] items-center">
          {myHand.length === 0 ? (
            <p className="text-gray-600 text-sm">Sin cartas</p>
          ) : (
            myHand.map(card => (
              <Card
                key={card.id}
                card={card}
                selected={selectedHandCards.includes(card.id)}
                onClick={() => !myDecision && toggleHandCard(card.id)}
                disabled={!!myDecision}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Other players' hand sizes ── */}
      {orderedPlayers.filter(p => p && p.id !== playerId).length > 0 && (
        <div className="flex gap-2 justify-center flex-wrap">
          {orderedPlayers.filter(p => p && p.id !== playerId).map(p => p && (
            <div
              key={p.id}
              className={`flex items-center gap-1.5 bg-gray-800 rounded-lg px-3 py-1.5 border ${
                p.connected ? 'border-gray-700' : 'border-gray-600 opacity-50'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${p.connected ? 'bg-green-400' : 'bg-gray-500'}`} />
              <span className="text-gray-300 text-sm">{p.name}</span>
              <span className="text-gray-500 text-xs">({p.hand_size ?? 0} cartas)</span>
              <span className="text-indigo-400 text-xs font-bold ml-1">{p.game_score ?? 0}pts</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Decision Panel ── */}
      {phase === 'deciding' && (
        <DecisionPanel sendMessage={sendMessage} />
      )}

      {phase === 'resolving' && (
        <div className="bg-gray-800 rounded-xl p-4 text-center">
          <p className="text-gray-400">Resolviendo mano...</p>
        </div>
      )}
    </div>
  )
}
