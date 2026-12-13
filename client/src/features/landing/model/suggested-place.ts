'use client';

// Carry the last clicked card's display name across a client-side navigation.
// Only the validated ID from the link decides where the vote goes. A reload,
// a shared link or a different ID gets the generic vote indicator instead.
let lastPick: { placeId: string; label: string } | undefined;

export function rememberPick(placeId: string, label: string) {
  lastPick = { placeId, label };
}

export function pickLabel(placeId?: string) {
  if (lastPick && lastPick.placeId === placeId) return lastPick.label;
}
