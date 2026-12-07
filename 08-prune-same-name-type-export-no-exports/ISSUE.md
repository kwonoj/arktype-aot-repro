# `@ark/aot` 3.0.4: a pruned Rsbuild build fails with "module has no exports" for `export const X = type(...)` with `export type X = typeof X.infer`

### Report

A production Rsbuild build with `precompile.rsbuild()` fails when a module exports a Type and a type alias with the same name. The build passes with `prune: false`, and when the alias has another name.

### Repro

```ts
// src/shape.ts
import { type } from "arktype"

export const Shape = type({ size: "number" })
export type Shape = typeof Shape.infer
```

```ts
// src/index.ts
import { Shape } from "./shape"

console.log(Shape.assert({ size: 1 }))
```

```ts
// rsbuild config
import { precompile } from "@ark/aot/unplugin"
export default { source: { entry: { index: "./src/index.ts" } }, plugins: [precompile.rsbuild()] }
```

`rsbuild build`:

```
ESModulesLinkingError: export 'Shape' (imported as 'Shape') was not found in './shape' (module has no exports)
```

Results:

```
alias with another name   no plugin                ok
alias with another name   plugin, prune: false     ok
alias with another name   plugin, default options  ok
alias with the same name  no plugin                ok
alias with the same name  plugin, prune: false     ok
alias with the same name  plugin, default options  FAILED
```

With plain Rspack and `builtin:swc-loader`, the first error is `builtin:swc-loader built shape.ts after arktype's loader read it, and the program as built reads what the build left out of its validators: a module calls a validator.`

### Versions

`@ark/aot` 3.0.4, `arktype` 3.0.4, `@rsbuild/core` 2.3.2, `@rspack/core` 2.3.2, Node 24.22.1, macOS arm64.
