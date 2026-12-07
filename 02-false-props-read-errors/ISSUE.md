# `@ark/aot` 3.0.4: false R4 errors "reads props, which a standalone validator lacks" for `this.props` and for JSX callback parameters

### Report

`ark check` and the bundler plugin report rule `R4` errors for member reads on values that cannot be arktype Types. The file only has to import a type from a module that also exports a Type. In a React codebase with class components this gives an error for almost each `this.props`. No option and no comment turns the rule off.

### Repro

```ts
// schemas.ts
import { type } from "arktype"
export const Shape = type({ kind: "'circle' | 'square'", size: "number" })
export type Shape = typeof Shape.infer
```

```tsx
// Panel.tsx
import React from "react"
import type { Shape } from "./schemas"

interface Props {
	shape: Shape
	label: string
}

class Panel extends React.Component<Props> {
	render() {
		const { label } = this.props
		return label
	}
}

export { Panel }
```

`npx arktype check Panel.tsx`:

```
Panel.tsx:11:11  label reads label, which a standalone validator lacks
  the build can't tell where `this.props` comes from, so it may be a Type, which the standalone runtime replaces with a validator
  If it isn't a Type, annotate it with its type. If it is, build with runtime: "arktype".
Panel.tsx:11:21  this.props reads props, which a standalone validator lacks
  the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
  If it isn't a Type, annotate it with its type. If it is, build with runtime: "arktype".
0 sites in 1 file: 0 accepted (100.0%), 2 errors outside a site
```

React is not necessary. This is enough:

```ts
import type { Shape } from "./schemas"
class Base<T> { props!: T; label = "" }
export class Widget extends Base<{ shape: Shape }> {
	a() { return this.props } // this.props reads props, which a standalone validator lacks
	b() { return this.label } // this.label reads label, which a standalone validator lacks
}
```

A second form, on parameters of callbacks that are JSX attributes of a component whose props type the build cannot read (a package component, or a `declare const`):

```tsx
import type { Shape } from "./schemas"
declare const List: (props: { render: (item: { label: string; to: string }) => unknown }) => null
export const a = <List render={item => item.label} /> // item.label reads label, ...
export const b = <List render={item => item.to} />    // item.to reads to, ...
```

The same occurs for `message`, `readonly` and each other name in `typeMemberKinds` (`out/graph.js`).

### What I found

- The file must import, type-only or not, from a module that exports an arktype value (`importsArk` in `out/precompile.js` reads imports from the text with a regular expression). Without that import there is no error. With the type re-exported through a file that has only `export type { Shape } from "./schemas"`, there is no error. That re-export is the only practical workaround I found.
- `this` has an unknown kind for each member that the class body does not declare (`thisKindOf` and `instanceKindOf` in `out/graph.js`), so each inherited member with the name of a Type method is reported.
- `allowUnsafe: true` does not change the result. The diagnostic in `unavailableReadDiagnosticOf` always has the severity `error`, while `unresolvedReadsOf` uses `this.unsafeSeverity` for a similar guess.
- `members` has no key for these names (`members.props must be removed`).
- The hint `annotate it with its type` does not work for `this`: `render(this: Panel)` has no effect, and `(this.props as Props).label` has no effect. Only `const self: Panel = this; self.props.label` removes the error.
- A build fails with the same message (tested with `precompile.rspack({ prune: false })`).

### Suggestion

- Do not treat `this` in a class as a possible Type. A class instance is not callable as a Type is.
- Let an import that is only for types (`import type`, or all specifiers with `type`) not count in `importsArk`.
- Give unsure reads the `allowUnsafe` severity, or add an option or a comment that turns the rule off.

### Versions

`@ark/aot` 3.0.4, `arktype` 3.0.4, Node 24.22.1, macOS arm64. The result is the same with and without an `ark.json`.
