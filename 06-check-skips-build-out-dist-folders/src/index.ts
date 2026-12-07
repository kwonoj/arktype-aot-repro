// the program imports each of the four modules
import { Field as BuildField } from "./build/schema"
import { Field as DistField } from "./dist/schema"
import { Field as FormsField } from "./forms/schema"
import { Field as OutField } from "./out/schema"

export const fields = [BuildField, DistField, FormsField, OutField]
