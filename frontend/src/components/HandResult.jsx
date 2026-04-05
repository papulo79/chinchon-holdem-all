import useGameStore from '../store/gameStore.js'
import Card from './Card.jsx'

const SUIT_SYMBOL = {
  espadas: '⚔',
  oros: '◆',
  bastos: '✦',
  copas: '♥',
}

export default function HandResult() {
  const { handResult, clearHandResult } = useGameStore()

  if (!handResult) return null

  const { hand_number, results } = handResult

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-gray-700">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">Resultado — Mano #{hand_number}</h2>
          <button onClick={clearHandResult} className="text-gray-400 hover:text-white text-2xl leading-none">×</button>
        </div>

        <div className="space-y-4 max-h-96 overflow-y-auto">
          {results.map(r => (
            <div
              key={r.player_id}
              className={`rounded-xl p-4 border ${
                r.score_gained ? 'border-yellow-500 bg-yellow-900/20' : 'border-gray-700 bg-gray-700/30'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="text-white font-semibold">{r.player_name}</span>
                  <span className="ml-2 text-xs text-gray-400 capitalize">
                    ({r.decision_type === 'reserve' ? 'reservar' :
                      r.decision_type === 'discard' ? 'descartar' : 'combinar'})
                  </span>
                </div>
                <div className="text-right">
                  {r.score_gained > 0 && (
                    <span className="text-yellow-400 font-bold text-lg">+1 punto</span>
                  )}
                  {r.hand_points > 0 && (
                    <div className="text-green-400 text-sm">{r.hand_points} pts combinación</div>
                  )}
                </div>
              </div>

              {/* Combination cards */}
              {r.decision_type === 'combine' && r.valid_combination && (
                <div className="mt-2">
                  <p className="text-gray-400 text-xs mb-1">Combinación:</p>
                  <div className="flex gap-1 flex-wrap">
                    {r.hand_cards_used.map(c => (
                      <Card key={c.id} card={c} small />
                    ))}
                    {r.community_cards_used.length > 0 && (
                      <>
                        <div className="flex items-center px-1 text-gray-500 text-xs">+</div>
                        {r.community_cards_used.map(c => (
                          <Card key={c.id} card={c} small />
                        ))}
                      </>
                    )}
                  </div>
                </div>
              )}

              {r.decision_type === 'combine' && !r.valid_combination && (
                <p className="text-red-400 text-xs mt-1">Combinación inválida</p>
              )}

              <div className="mt-2 text-xs text-gray-400">
                Puntuación total: <span className="text-white font-bold">{r.total_score}</span>
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-gray-500 text-xs mt-4">
          Esta ventana se cerrará automáticamente...
        </p>
      </div>
    </div>
  )
}
