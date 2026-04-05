import { create } from 'zustand'

const useGameStore = create((set, get) => ({
  // Player identity
  playerId: null,
  playerName: null,

  // Room
  roomCode: null,
  roomStatus: null, // waiting, playing, game_over
  players: {},       // {id: {id, name, game_score, connected, hand_size}}
  playerOrder: [],
  hostId: null,
  timerSeconds: 30,
  wins: {},

  // Game
  communityCards: [],
  myHand: [],
  handNumber: 0,
  phase: null,
  deckSize: 0,
  decisionsMade: [],   // player_ids who decided
  myDecision: null,    // null or decision type string

  // UI state
  selectedHandCards: [],
  selectedCommunityCards: [],
  handResult: null,
  timeLeft: 0,
  timerInterval: null,

  // Rematch
  rematchVotes: 0,
  rematchNeeded: 0,
  myRematchVoted: false,

  // ── Actions ──────────────────────────────────────────────────────────────

  setIdentity: (playerId, playerName) => set({ playerId, playerName }),

  setRoomCode: (roomCode) => set({ roomCode }),

  updateRoom: (room) => {
    const playersMap = {}
    for (const p of room.players || []) {
      playersMap[p.id] = p
    }
    set({
      roomCode: room.room_code,
      roomStatus: room.status,
      hostId: room.host_id,
      timerSeconds: room.timer_seconds,
      wins: room.wins || {},
      players: playersMap,
    })
  },

  updateGame: (state) => {
    const playersMap = {}
    for (const [id, p] of Object.entries(state.players || {})) {
      playersMap[id] = p
    }
    set({
      communityCards: state.community_cards || [],
      handNumber: state.hand_number || 0,
      phase: state.phase,
      deckSize: state.deck_size || 0,
      decisionsMade: state.decisions_made || [],
      playerOrder: state.player_order || [],
      players: playersMap,
    })
  },

  updateHand: (hand) => set({ myHand: hand }),

  playerJoined: (player) => set((s) => ({
    players: { ...s.players, [player.id]: player },
  })),

  playerDisconnected: (playerId) => set((s) => ({
    players: {
      ...s.players,
      [playerId]: s.players[playerId]
        ? { ...s.players[playerId], connected: false }
        : s.players[playerId],
    },
  })),

  playerDecided: (playerId) => set((s) => ({
    decisionsMade: s.decisionsMade.includes(playerId)
      ? s.decisionsMade
      : [...s.decisionsMade, playerId],
  })),

  setMyDecision: (decisionType) => set({ myDecision: decisionType }),

  setHandResult: (result) => set({ handResult: result }),

  clearHandResult: () => set({ handResult: null }),

  toggleHandCard: (cardId) => set((s) => {
    const selected = s.selectedHandCards
    if (selected.includes(cardId)) {
      return { selectedHandCards: selected.filter(id => id !== cardId) }
    }
    return { selectedHandCards: [...selected, cardId] }
  }),

  toggleCommunityCard: (cardId) => set((s) => {
    const selected = s.selectedCommunityCards
    if (selected.includes(cardId)) {
      return { selectedCommunityCards: selected.filter(id => id !== cardId) }
    }
    return { selectedCommunityCards: [...selected, cardId] }
  }),

  clearSelection: () => set({ selectedHandCards: [], selectedCommunityCards: [] }),

  startTimer: (seconds) => {
    // Clear any existing timer
    const existing = get().timerInterval
    if (existing) clearInterval(existing)

    set({ timeLeft: seconds })
    const interval = setInterval(() => {
      const current = get().timeLeft
      if (current <= 0) {
        clearInterval(interval)
        set({ timerInterval: null })
      } else {
        set({ timeLeft: current - 1 })
      }
    }, 1000)
    set({ timerInterval: interval })
  },

  stopTimer: () => {
    const interval = get().timerInterval
    if (interval) clearInterval(interval)
    set({ timerInterval: null, timeLeft: 0 })
  },

  setRematchVote: (votes, needed, myVoted) => set({
    rematchVotes: votes,
    rematchNeeded: needed,
    myRematchVoted: myVoted !== undefined ? myVoted : get().myRematchVoted,
  }),

  markMyRematchVoted: () => set({ myRematchVoted: true }),

  resetGame: () => set({
    communityCards: [],
    myHand: [],
    handNumber: 0,
    phase: null,
    deckSize: 0,
    decisionsMade: [],
    myDecision: null,
    selectedHandCards: [],
    selectedCommunityCards: [],
    handResult: null,
    timeLeft: 0,
    rematchVotes: 0,
    rematchNeeded: 0,
    myRematchVoted: false,
  }),
}))

export default useGameStore
