export type Role = "thinker" | "honest" | "bluffer";
export type RoomStatus = "lobby" | "role_reveal" | "answer_reveal" | "guessing" | "result" | "finished" | "ended";

export type PlayerState = {
  id: string;
  nickname: string;
  ready: boolean;
  connected: boolean;
  score: number;
  role?: Role;
  lastSeenAt: number;
};

export type Card = {
  id: string;
  term: string;
  answer: string;
  tags: [string, string, string];
  primaryTag: string;
  rarityNote: string;
  tagIntent: [string, string, string];
};

export type GameState = {
  code: string;
  hostPlayerId: string;
  status: RoomStatus;
  players: PlayerState[];
  totalRounds: 1 | 3 | 5;
  answerSeconds: number;
  currentRound: number;
  roundStartedAt?: number;
  answerHiddenAt?: number;
  card?: Card;
  guessedPlayerId?: string;
  result?: {
    correct: boolean;
    thinkerId: string;
    honestId: string;
    guessedPlayerId: string;
    points: Record<string, number>;
  };
};

export type PublicGameState = Omit<GameState, "players" | "card" | "result"> & {
  players: Array<Omit<PlayerState, "role"> & { role?: Role }>;
  card?: Omit<Card, "answer"> & { answer?: string };
  result?: GameState["result"];
};
