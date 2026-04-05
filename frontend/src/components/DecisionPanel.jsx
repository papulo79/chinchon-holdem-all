import { useState } from 'react'
import useGameStore from '../store/gameStore.js'

export default function DecisionPanel({ sendMessage }) {
  const {
    myHand,
    communityCards,
    selectedHandCards,
    selectedCommunityCards,
    myDecision,
    setMyDecision,
    clearSelection,
    decisionsMade,
    players,
    playerOrder,
    playerId,
    decisionError,
  } = useGameStore()

  const [localError, setLocalError] = useState(null)

  const nHand = selectedHandCards.length
  const nComm = selectedCommunityCards.length

  const canReserve = true
  const canDiscard = nHand >= 1 && nComm === 0
  const canCombine = nHand >= 1 && nComm >= 1 && (nHand + nComm) >= 3

  const sendDecision = (type) => {
    setLocalError(null)
    const msg = {
      type: 'make_decision',
      decision_type: type,
      hand_cards: type === 'reserve' ? [] : selectedHandCards,
      community_cards: type === 'combine' ? selectedCommunityCards : [],
    }
    sendMessage(msg)
    setMyDecision(type)
    clearSelection()
  }

  // Who has decided
  const orderedPlayers = playerOrder.length
    ? playerOrder.map(id => players[id]).filter(Boolean)
    : Object.values(players)

  if (myDecision) {
    return (
      <div className="bg-gray-800 rounded-xl p-4 text-center">
        <p className="text-green-400 font-semibold mb-3">
          Decisión enviada:{' '}
          <span className="text-white">
            {myDecision === 'reserve' ? 'Reservar' :
             myDecision === 'discard' ? 'Descartar' : 'Combinar'}
          </span>
        </p>
        <p className="text-gray-400 text-sm mb-3">Esperando a otros jugadores...</p>
        <div className="flex justify-center gap-3">
          {orderedPlayers.map(p => p && (
            <div key={p.id} className="flex flex-col items-center gap-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                  decisionsMade.includes(p.id)
                    ? 'border-green-500 bg-green-900/40 text-green-300'
                    : 'border-gray-600 bg-gray-700 text-gray-400'
                }`}
                title={p.name}
              >
                {decisionsMade.includes(p.id) ? '✓' : '?'}
              </div>
              <span className="text-xs text-gray-500 max-w-12 truncate">{p.name.split(' ')[0]}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gray-800 rounded-xl p-4 space-y-3">
      {/* Selection summary */}
      {(nHand > 0 || nComm > 0) && (
        <div className="text-xs text-gray-400 text-center">
          Seleccionadas: <span className="text-white">{nHand} de mano</span>
          {nComm > 0 && <> + <span className="text-indigo-300">{nComm} comunitarias</span></>}
        </div>
      )}

      {/* Error messages */}
      {(decisionError || localError) && (
        <div className="bg-red-900/50 border border-red-500 rounded-lg p-2 text-red-300 text-sm text-center">
          {decisionError || localError}
        </div>
      )}

      {/* Decision buttons */}
      <div className="flex gap-2 flex-wrap justify-center">
        <button
          className="btn-secondary"
          onClick={() => sendDecision('reserve')}
          disabled={!canReserve}
          title="Guardar ambas cartas, sin combinación"
        >
          Reservar
        </button>

        <button
          className="btn-danger"
          onClick={() => sendDecision('discard')}
          disabled={!canDiscard}
          title="Descartar cartas seleccionadas de tu mano"
        >
          Descartar {nHand > 0 ? `(${nHand})` : ''}
        </button>

        <button
          className="btn-success"
          onClick={() => sendDecision('combine')}
          disabled={!canCombine}
          title="Formar combinación con las cartas seleccionadas"
        >
          Combinar
        </button>
      </div>

      {/* Hints */}
      <div className="text-xs text-gray-500 text-center space-y-0.5">
        <div>Reservar: sin cambios · Descartar: selecciona cartas de mano</div>
        <div>Combinar: selecciona ≥1 mano + ≥1 comunitaria (≥3 total)</div>
      </div>
    </div>
  )
}
