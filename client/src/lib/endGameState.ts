export type EndGameDialogState = {
  open: boolean;
  submitted: boolean;
};

export function cancelEndGame(state: EndGameDialogState): EndGameDialogState {
  return { ...state, open: false };
}

export function confirmEndGame(state: EndGameDialogState): EndGameDialogState {
  return { ...state, open: false, submitted: true };
}
