// Multiplayer karakter renkleri. Bir odada her renk tek oyuncuya aittir.
// hue: sarı gövdenin boyanacağı renk tonu (null = sprite'ın kendi sarısı).
export const BOY_COLORS = [
  { id: "yellow", name: "Yellow Boy", hex: "#ffe15b", hue: null },
  { id: "blue", name: "Blue Boy", hex: "#4fb3ff", hue: 210 },
  { id: "green", name: "Green Boy", hex: "#6fe36a", hue: 120 },
  { id: "red", name: "Red Boy", hex: "#ff5f5f", hue: 0 },
];

export function boyColor(id) {
  return BOY_COLORS.find((c) => c.id === id) || BOY_COLORS[0];
}

// Önce oyuncunun sırasına düşen rengi, o doluysa ilk boş rengi verir.
export function freeBoyColor(slot, takenIds) {
  const taken = new Set(takenIds);
  const preferred = BOY_COLORS[slot % BOY_COLORS.length];
  if (!taken.has(preferred.id)) return preferred;
  return BOY_COLORS.find((c) => !taken.has(c.id)) || preferred;
}
