// Yellow Boy'un kazanmadığı yem puanı: AI'ın hayalet yeme skoru dahil değildir.
export function remainingPelletPoints(grid) {
  return grid.reduce((total, row) => total + row.reduce(
    (sum, cell) => sum + (cell === 2 ? 10 : cell === 3 ? 50 : 0), 0,
  ), 0);
}
