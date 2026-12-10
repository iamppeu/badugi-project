export type Stone = "black" | "white";
/** Index of an intersection: y * size + x. */
export type Point = number;
export type Board = { readonly size: number; readonly cells: readonly (Stone | null)[] };
export type Group = { stones: Point[]; liberties: Point[] };
export type PlayResult =
  | { ok: true; board: Board; captured: Point[] }
  | { ok: false; reason: "occupied" | "no-liberties" };

type Coords = [x: number, y: number][];

export const pointAt = (size: number, x: number, y: number): Point => y * size + x;

export const opponent = (stone: Stone): Stone => (stone === "black" ? "white" : "black");

export function createBoard(size: number, stones: { black?: Coords; white?: Coords } = {}): Board {
  const cells: (Stone | null)[] = Array(size * size).fill(null);
  for (const [x, y] of stones.black ?? []) cells[pointAt(size, x, y)] = "black";
  for (const [x, y] of stones.white ?? []) cells[pointAt(size, x, y)] = "white";
  return { size, cells };
}

export function neighbors(size: number, point: Point): Point[] {
  const x = point % size;
  const y = Math.floor(point / size);
  const result: Point[] = [];
  if (x > 0) result.push(point - 1);
  if (x < size - 1) result.push(point + 1);
  if (y > 0) result.push(point - size);
  if (y < size - 1) result.push(point + size);
  return result;
}

/** The connected stones containing `point` and the empty intersections they share. */
export function groupAt(board: Board, point: Point): Group {
  const color = board.cells[point];
  const stones = new Set<Point>([point]);
  const liberties = new Set<Point>();
  const stack = [point];
  while (stack.length) {
    const current = stack.pop()!;
    for (const next of neighbors(board.size, current)) {
      const cell = board.cells[next];
      if (cell === null) liberties.add(next);
      else if (cell === color && !stones.has(next)) {
        stones.add(next);
        stack.push(next);
      }
    }
  }
  return { stones: [...stones], liberties: [...liberties] };
}

export function groupsOf(board: Board, color: Stone): Group[] {
  const seen = new Set<Point>();
  const groups: Group[] = [];
  board.cells.forEach((cell, point) => {
    if (cell !== color || seen.has(point)) return;
    const group = groupAt(board, point);
    group.stones.forEach((stone) => seen.add(stone));
    groups.push(group);
  });
  return groups;
}

export function play(board: Board, point: Point, color: Stone): PlayResult {
  if (board.cells[point] !== null) return { ok: false, reason: "occupied" };
  const cells = [...board.cells];
  cells[point] = color;
  let next: Board = { size: board.size, cells };
  const captured: Point[] = [];
  for (const neighbor of neighbors(board.size, point)) {
    if (next.cells[neighbor] !== opponent(color)) continue;
    const group = groupAt(next, neighbor);
    if (group.liberties.length > 0) continue;
    group.stones.forEach((stone) => (cells[stone] = null));
    captured.push(...group.stones);
  }
  next = { size: board.size, cells };
  if (captured.length === 0 && groupAt(next, point).liberties.length === 0) {
    return { ok: false, reason: "no-liberties" };
  }
  return { ok: true, board: next, captured };
}

export function legalMoves(board: Board, color: Stone): Point[] {
  return board.cells.flatMap((_, point) => (play(board, point, color).ok ? [point] : []));
}
