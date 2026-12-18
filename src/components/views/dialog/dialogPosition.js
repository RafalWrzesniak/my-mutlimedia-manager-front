// Inline style for react-modal that puts the dialog's top left corner at the given point (viewport pixels).
export function dialogPositionAt(left, top) {
  return { content: { left: `${Math.round(left)}px`, top: `${Math.round(top)}px` } };
}
