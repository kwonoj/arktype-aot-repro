# `@ark/aot` 3.0.4: the Rspack/Rsbuild plugin corrupts imported binary assets (bytes are decoded as UTF-8 and encoded again)

### Report

With `precompile.rspack()` or `precompile.rsbuild()` from `@ark/aot/unplugin`, a binary file that a module imports as an asset is not emitted byte for byte. The emitted file is equal to `Buffer.from(source.toString("utf8"), "utf8")`. No arktype definition is necessary.

### Repro

```js
// src/index.js
import photo from "./photo.jpg" // 65,536 bytes that are not valid UTF-8
console.log(photo)
```

```js
// rspack config
import { precompile } from "@ark/aot/unplugin"
export default {
	mode: "production",
	entry: "./src/index.js",
	module: { rules: [{ test: /\.jpg$/, type: "asset/resource" }] },
	plugins: [precompile.rspack()]
}
```

Result:

```
source          65536 bytes  sha256 99d69da4...
without plugin  65536 bytes  sha256 99d69da4...  identical
with plugin     118958 bytes  sha256 be308f71...  DIFFERENT
                equal to Buffer.from(source.toString("utf8")): true (118958 bytes)
```

The same occurs with Rsbuild (`plugins: [precompile.rsbuild()]`, default asset rules).

### Cause

`out/unplugin.js`, the `unwrittenChecker` plugin (line 746 in 3.0.4), has this transform filter:

```js
id: {
    // Rspack has no id for what a loader generates
    include: /./,
    exclude: [/^\0/, /[/\\]node_modules[/\\]/]
},
code: /\bimport\b/
```

unplugin adds its Rspack transform loader to each module that the id filter matches, and `/./` matches asset modules. That loader is not raw: it gets the content as a string and gives the string back (`callback(null, source, map)`) when the code filter does not match or the handler returns nothing. The handler ignores assets (`isInert`), but the content is already a string at that time.

When I change the `include` to script extensions only (`/\.(?:[cm]?[jt]sx?|vue|svelte|astro|mdx)(?:\?.*)?$/`), the emitted file is identical to the source.

### Versions

`@ark/aot` 3.0.4, `arktype` 3.0.4, `@rspack/core` 2.3.2 and 2.3.6, `@rsbuild/core` 2.3.2 and 2.3.8, Node 24.22.1, macOS arm64.
