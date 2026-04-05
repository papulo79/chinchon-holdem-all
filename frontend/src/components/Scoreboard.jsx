import useGameStore from '../store/gameStore.js'

export default function Scoreboard({ onClose }) {
  const { players, playerOrder, playerId, wins } = useGameStore()

  const ordered = playerOrder.length
    ? playerOrder.map(id => players[id]).filter(Boolean)
    : Object.values(players)

  const hasWins = Object.keys(wins || {}).length > 0

  return (
    <div className="absolute top-12 right-0 z-40 bg-gray-800 rounded-xl shadow-2xl p-4 w-56 border border-gray-700">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-white font-bold text-sm">Puntuaciones</h3>
        {onClose && (
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg leading-none">
            ×
          </button>
        )}
      </div>

      <ul className="space-y-2">
        {ordered.map(p => p && (
          <li key={p.id} className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${p.connected ? 'bg-green-400' : 'bg-gray-500'}`} />
            <span className={`flex-1 text-sm truncate ${p.id === playerId ? 'text-indigo-300 font-semibold' : 'text-gray-300'}`}>
              {p.name}
            </span>
            <span className="text-white font-bold tabular-nums">{p.game_score ?? 0}</span>
          </li>
        ))}
      </ul>

      {hasWins && (
        <>
          <div className="border-t border-gray-600 mt-3 pt-3">
            <p className="text-gray-500 text-xs mb-2">Victorias históricas</p>
            {Object.entries(wins).map(([name, count]) => (
              <div key={name} className="flex justify-between text-xs">
                <span className="text-gray-400">{name}</span>
                <span className="text-yellow-400 font-bold">{count}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
