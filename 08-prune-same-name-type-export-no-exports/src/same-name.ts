import { type } from "arktype"

export const Shape = type({ size: "number" })
export type Shape = typeof Shape.infer
