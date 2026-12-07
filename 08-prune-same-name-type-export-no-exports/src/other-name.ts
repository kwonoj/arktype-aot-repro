import { type } from "arktype"

export const Shape = type({ size: "number" })
export type ShapeData = typeof Shape.infer
