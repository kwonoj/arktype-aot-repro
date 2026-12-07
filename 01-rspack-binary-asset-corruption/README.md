# 01: the Rspack and Rsbuild plugin corrupts imported binary assets

## Expected

A file that a module imports as an asset (`import photo from "./photo.jpg"`) is emitted byte for byte.

## Actual

With `precompile.rsbuild()` or `precompile.rspack()` in the plugin list, the emitted file is larger and has other bytes. It is equal to `Buffer.from(source.toString("utf8"), "utf8")`: the bytes were decoded as UTF-8 text and encoded again, so each byte sequence that is not valid UTF-8 became U+FFFD (3 bytes).

The project does not need an arktype definition. One import of a binary file from outside `node_modules` is enough.

## Run

```sh
npm install --ignore-scripts
npm run repro
```

`npm run repro` uses Rsbuild. `npm run repro:rspack` does the same with plain `@rspack/core` and `precompile.rspack()`.

The script writes `src/photo.jpg` (65,536 bytes from a fixed seed, with JPEG start and end markers), builds `src/index.js` without the plugin and with it, and compares each emitted `.jpg` with the source.

## Output

`npm run repro`:

```

> repro-01-rspack-binary-asset-corruption@0.0.0 repro
> node repro.mjs rsbuild

bundler: rsbuild
source          65536 bytes  sha256 99d69da42a8a21c7b606b958523ffe9b9686b5f92792810022342a70c3ea8aca
without plugin  65536 bytes  sha256 99d69da42a8a21c7b606b958523ffe9b9686b5f92792810022342a70c3ea8aca  identical
with plugin     118958 bytes  sha256 be308f71afabead4969c968a0f5c64fc6e26702aa0941552095181c8f16c66f6  DIFFERENT
                equal to Buffer.from(source.toString("utf8")): true (118958 bytes)

FAIL: the emitted asset is not the source file when the @ark/aot plugin is on
```

`npm run repro:rspack`:

```

> repro-01-rspack-binary-asset-corruption@0.0.0 repro:rspack
> node repro.mjs rspack

bundler: rspack
source          65536 bytes  sha256 99d69da42a8a21c7b606b958523ffe9b9686b5f92792810022342a70c3ea8aca
without plugin  65536 bytes  sha256 99d69da42a8a21c7b606b958523ffe9b9686b5f92792810022342a70c3ea8aca  identical
with plugin     118958 bytes  sha256 be308f71afabead4969c968a0f5c64fc6e26702aa0941552095181c8f16c66f6  DIFFERENT
                equal to Buffer.from(source.toString("utf8")): true (118958 bytes)

FAIL: the emitted asset is not the source file when the @ark/aot plugin is on
```

## Cause

`node_modules/@ark/aot/out/unplugin.js`, lines 746 to 773, the second plugin that the factory returns for Rspack, Rsbuild, webpack, Vite, Rollup and Rolldown (`unwrittenChecker`):

```js
transform: {
    ...(meta.framework !== "vite" && { order: "post" }),
    filter: {
        id: {
            // Rspack has no id for what a loader generates
            include: /./,
            exclude: [/^\0/, /[/\\]node_modules[/\\]/]
        },
        code: /\bimport\b/
    },
    async handler(code, id) { ... }
}
```

`include: /./` matches each module outside `node_modules`, asset modules too. For Rspack, unplugin adds its transform loader (`unplugin/dist/rspack/loaders/transform.mjs`) to each module that the id filter matches. That loader is not a raw loader, so Rspack gives it the file content as a string. When the `code` filter does not match, or when the handler returns nothing, the loader calls `callback(null, source, map)` with that string, and Rspack encodes the string as UTF-8 again. The handler itself already ignores assets (`isInert`), but the damage is done before the handler runs.

## Fix that was tested

Line 755 was changed in `node_modules` to match script files only:

```js
include: /\.(?:[cm]?[jt]sx?|vue|svelte|astro|mdx)(?:\?.*)?$/,
```

With that change both `npm run repro` and `npm run repro:rspack` print `PASS` (the emitted file has the sha256 of the source). The change was then reverted; `node_modules` in this folder is not patched. The comment on that line says that Rspack has no id for what a loader generates, so the correct fix is possibly different, for example a check of the module type before the loader is added, or a raw loader.

## Versions

- `@ark/aot` 3.0.4 and `arktype` 3.0.4. 3.0.4 is the newest `@ark/aot` on npm (`npm view @ark/aot version`), so there is no newer version to test.
- Node 24.22.1, npm 11.11.0, macOS (darwin arm64).
- `@rsbuild/core` 2.3.2 and `@rspack/core` 2.3.2.
- Also reproduced with `@rsbuild/core` 2.3.8 and `@rspack/core` 2.3.6, with the same sizes and hashes.
- webpack was not tested.
