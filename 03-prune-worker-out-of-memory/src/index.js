import { widgets } from "./generated/index.js"
import { Widget } from "./schema.js"

console.log(Widget.assert({ name: "a", size: widgets.length }))
