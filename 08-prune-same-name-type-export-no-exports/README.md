# 08: a pruned Rsbuild build fails with "module has no exports" when a module exports a Type and a type alias with the same name

This defect was found during the work on the other folders. It is not in the first list of defects.

## Expected

This module builds. It is the usual way to export a Type and its inferred type:

```ts
import { type } from "arktype"

export const Shape = type({ size: "number" })
export type Shape = typeof Shape.infer
```

## Actual

A production Rsbuild build with `precompile.rsbuild()` and default options fails:

```
ESModulesLinkingError: export 'Shape' (imported as 'Shape') was not found in './same-name' (module has no exports)
```

The build passes with `prune: false`, without the plugin, and when the type alias has another name (`export type ShapeData = typeof Shape.infer`).

## Run

```sh
npm install --ignore-scripts
npm run repro
```

The script builds two entries three times each: without the plugin, with `precompile.rsbuild({ prune: false })`, and with `precompile.rsbuild()`.

## Output

```

> repro-08-prune-same-name-type-export-no-exports@0.0.0 repro
> node repro.mjs

entry-other-name  no plugin                ok
entry-other-name  plugin, prune: false     ok
entry-other-name  plugin, default options  ok
entry-same-name  no plugin                ok
entry-same-name  plugin, prune: false     ok
entry-same-name  plugin, default options  FAILED
      × ESModulesLinkingError: export 'Shape' (imported as 'Shape') was not found in './same-name' (module has no exports)
         ╭─[2:12]

FAIL: a build failed
```

## Cause

Not found. Notes:

- Only the pruned build fails, so the fault is in what the plugin writes for the module after the scan of the bundle, in the `finishModules` step of `out/unplugin.js` (`answerBuilt`, line 506).
- With plain `@rspack/core` 2.3.2, `precompile.rspack()` and a `builtin:swc-loader` rule for `.ts`, the same two modules gave a different first error in a run by hand: `builtin:swc-loader built schemas.ts after arktype's loader read it, and the program as built reads what the build left out of its validators: a module calls a validator. Run it ahead of arktype's, or set prune: false to build each validator whole.`, followed by the same `ESModulesLinkingError`. That run is not part of `npm run repro`.
- Other bundlers were not tested.

## Versions

- `@ark/aot` 3.0.4 and `arktype` 3.0.4. 3.0.4 is the newest `@ark/aot` on npm (`npm view @ark/aot version`), so there is no newer version to test.
- Node 24.22.1, npm 11.11.0, macOS (darwin arm64).
- `@rsbuild/core` 2.3.2 and `@rspack/core` 2.3.2.
- The plugin fails on `@rspack/core` 2.3.3 and later for another reason, so this folder must stay on 2.3.2.
