import React from 'react'

const SUIT_CONFIG = {
  espadas: {
    color: 'text-blue-900',
    bgAccent: 'from-blue-50 to-blue-100',
    symbol: '⚔',
    label: 'Esp',
  },
  oros: {
    color: 'text-yellow-600',
    bgAccent: 'from-yellow-50 to-yellow-100',
    symbol: '◆',
    label: 'Oro',
  },
  bastos: {
    color: 'text-green-700',
    bgAccent: 'from-green-50 to-green-100',
    symbol: '✦',
    label: 'Bas',
  },
  copas: {
    color: 'text-red-600',
    bgAccent: 'from-red-50 to-red-100',
    symbol: '♥',
    label: 'Cop',
  },
}

const SHORT_NAME = {
  AS: 'AS',
  SOTA: 'So',
  CABALLO: 'Ca',
  REY: 'Re',
}

function getShort(name) {
  return SHORT_NAME[name] || name
}

export default function Card({
  card,
  selected = false,
  onClick,
  disabled = false,
  faceDown = false,
  small = false,
}) {
  if (!card) return null

  if (faceDown) {
    return (
      <div
        className={`
          card-base
          ${small ? 'w-10 h-14' : 'w-14 h-20'}
          bg-gradient-to-br from-indigo-700 to-indigo-900
          flex items-center justify-center
          ${disabled ? 'card-disabled' : onClick ? 'hover:scale-105 cursor-pointer' : ''}
          ${selected ? 'card-selected' : ''}
        `}
        onClick={disabled ? undefined : onClick}
      >
        <span className="text-white text-opacity-40 text-xl">🂠</span>
      </div>
    )
  }

  const cfg = SUIT_CONFIG[card.suit] || SUIT_CONFIG.espadas
  const short = getShort(card.name)

  return (
    <div
      className={`
        card-base
        bg-gradient-to-br ${cfg.bgAccent}
        ${small ? 'w-10 h-14 p-0.5' : 'w-14 h-20 p-1'}
        flex flex-col justify-between
        ${disabled ? 'card-disabled' : onClick ? 'hover:-translate-y-1 cursor-pointer' : ''}
        ${selected ? 'card-selected' : ''}
        border border-gray-200
      `}
      onClick={disabled ? undefined : onClick}
      title={`${card.name} de ${card.suit} (${card.points}pts)`}
    >
      {/* Top label */}
      <div className={`flex justify-between items-start ${cfg.color}`}>
        <span className={`font-bold ${small ? 'text-xs' : 'text-sm'} leading-none`}>{short}</span>
        <span className={`${small ? 'text-xs' : 'text-sm'} leading-none`}>{cfg.symbol}</span>
      </div>

      {/* Center symbol */}
      <div className={`text-center ${cfg.color} ${small ? 'text-lg' : 'text-2xl'} leading-none`}>
        {cfg.symbol}
      </div>

      {/* Bottom label (rotated) */}
      <div className={`flex justify-between items-end ${cfg.color} rotate-180`}>
        <span className={`font-bold ${small ? 'text-xs' : 'text-sm'} leading-none`}>{short}</span>
        <span className={`${small ? 'text-xs' : 'text-sm'} leading-none`}>{cfg.symbol}</span>
      </div>
    </div>
  )
}
