import { type } from "arktype";

const Widget = type({ id: "string", size: "number" });

console.log(Widget.allows({ id: "a", size: 1 }));
