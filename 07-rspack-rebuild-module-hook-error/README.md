# 07: the Rspack plugin fails on Rspack 2.3.3 and later

## Versions

- `@ark/aot` 3.0.4 (the latest version on 2026-12-06)
- `arktype` 3.0.4
- `@rsbuild/core` 2.3.8
- `@rspack/core` 2.3.6
- Node 24.22.1, macOS

## Expected

A build with `precompile.rsbuild()` passes, as it does on Rspack 2.3.2.

## Actual

The build fails. Rspack rejects a call that the plugin makes:

```
error   compilation.rebuildModule() is only supported in compiler.hooks.finishMake. Move the rebuild from finishModules or later hooks to finishMake.
```

The same project builds without the plugin.

## Run

```sh
npm install --ignore-scripts
npm run repro
```

Output:

```
without the plugin: exit 0
with precompile.rsbuild(): exit 1
Rsbuild v2.3.8

info    build started...
error   Failed to build.
error   compilation.rebuildModule() is only supported in compiler.hooks.finishMake. Move the rebuild from finishModules or later hooks to finishMake.
FAIL: the build fails only with the plugin
```

The script exits with code 1 when the defect is present.

## Which Rspack versions

The project is one module with one Type. Only the `@rspack/core` version changes (set with `overrides`).

| `@rspack/core` | Result |
| -------------- | ------ |
| 2.3.2          | pass   |
| 2.3.3          | fail   |
| 2.3.4          | fail   |
| 2.3.5          | fail   |
| 2.3.6          | fail   |

`@ark/aot` 3.0.4 lists `@rspack/core` 2.2.9 as its development dependency.

## Cause

`node_modules/@ark/aot/out/unplugin.js` calls `compilation.rebuildModule()` in a `compilation.hooks.finishModules` handler:

- line 337: `compilation.hooks.finishModules.tapPromise(...)`
- lines 568 and 573: `compilation.rebuildModule(module, answered)`

Rspack 2.3.3 and later accept `rebuildModule()` only in `compiler.hooks.finishMake`.
