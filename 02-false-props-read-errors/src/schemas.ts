import { type } from "arktype"

export const Shape = type({ kind: "'circle' | 'square'", size: "number" })
export type Shape = typeof Shape.infer
