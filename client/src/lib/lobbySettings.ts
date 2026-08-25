export const LOBBY_ROUNDS = [1, 3, 5] as const;

export function getLobbySettingsModel(input: { isHost: boolean; totalRounds: number; answerSeconds: number }) {
  return {
    visible: input.isHost,
    editable: input.isHost,
    rounds: LOBBY_ROUNDS,
    selectedRound: input.totalRounds,
    answerSeconds: input.answerSeconds,
  };
}
