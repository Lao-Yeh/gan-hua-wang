type NextSettings = { totalRounds: 1 | 3 | 5; answerSeconds: number };

type SettingsMutation = { mutate: (input: { code: string; playerId: string; token: string; totalRounds: 1 | 3 | 5; answerSeconds: number }) => unknown };

export function createLobbySettingsUpdater(mutation: SettingsMutation, base: { code: string; playerId: string; token: string }) {
  return (next: NextSettings) => mutation.mutate({ ...base, ...next });
}
