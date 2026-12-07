import { type } from "arktype"

// "strin" is a typo, which throws a ParseError at runtime
export const Field = type({ name: "strin" })
