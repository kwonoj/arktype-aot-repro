# `@ark/aot`: `precompile.rsbuild()` / `precompile.rspack()` fails on Rspack 2.3.3 and later (`rebuildModule() is only supported in compiler.hooks.finishMake`)

## Versions

`@ark/aot` 3.0.4, `arktype` 3.0.4, `@rspack/core` 2.3.6, `@rsbuild/core` 2.3.8, Node 24.

## What happens

A project with one module and one Type fails to build when the plugin is on:

```
error   compilation.rebuildModule() is only supported in compiler.hooks.finishMake. Move the rebuild from finishModules or later hooks to finishMake.
```

The same build passes with `@rspack/core` 2.3.2. It fails with 2.3.3, 2.3.4, 2.3.5 and 2.3.6.

## Repro

```ts
// src/index.ts
import { type } from "arktype";

const Widget = type({ id: "string", size: "number" });

console.log(Widget.allows({ id: "a", size: 1 }));
```

```ts
// rsbuild.config.ts
import { precompile } from "@ark/aot/unplugin";
import { defineConfig } from "@rsbuild/core";

export default defineConfig({
  source: { entry: { index: "./src/index.ts" } },
  output: { target: "node" },
  plugins: [precompile.rsbuild()],
});
```

`npx rsbuild build` fails with the error above.

## Cause

`out/unplugin.js` calls `compilation.rebuildModule()` in a `compilation.hooks.finishModules` handler (line 337, calls at lines 568 and 573). Rspack 2.3.3 and later accept that call only in `compiler.hooks.finishMake`.

## Expected

The plugin works on the current Rspack 2.3 line, or the package states the Rspack versions that it supports.
