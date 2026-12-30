export const finishes = {
  chrome: "Хром",
  white: "Белый",
  green: "Зелёный",
} as const;

export const shapes = { ball: "Шарик", clover: "Клевер" } as const;
export type Finish = keyof typeof finishes;
export type OrnamentShape = keyof typeof shapes;
export type Position = { x: number; y: number; z: number };

export type OrnamentInput = Position & {
  id: string;
  nickname: string;
  wish: string;
  color: Finish;
  shape: OrnamentShape;
};

export type Ornament = OrnamentInput & { createdAt: string };

export const nicknameLimit = 28;
export const wishLimit = 160;

export function parseOrnament(input: unknown): OrnamentInput | null {
  if (!input || typeof input !== "object") return null;
  const { id, nickname, wish, color, shape = "ball", x, y, z } = input as Record<string, unknown>;
  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ||
    typeof nickname !== "string" ||
    typeof wish !== "string" ||
    typeof color !== "string" ||
    !Object.hasOwn(finishes, color) ||
    (shape !== "ball" && shape !== "clover") ||
    typeof x !== "number" ||
    typeof y !== "number" ||
    typeof z !== "number" ||
    ![x, y, z].every(Number.isFinite)
  ) return null;

  const name = nickname.trim();
  const message = wish.trim();
  if (
    !name || [...name].length > nicknameLimit || [...message].length > wishLimit ||
    /[\x00-\x1f\x7f]/.test(name) || /[\x00-\x08\x0b-\x1f\x7f]/.test(message) ||
    y < 0.3 || y > 5.4 || Math.hypot(x, z) > 2.45
  ) return null;

  return { id, nickname: name, wish: message, color: color as Finish, shape, x, y, z };
}
