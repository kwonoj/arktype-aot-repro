# 03: the precompiler's worker thread runs out of memory, and the build goes on with prune off (or fails)

## Expected

A production build with the plugin prunes, or it stops with a clear message that says how much memory the precompiler needs and how to give it.

## Actual

The precompiler's worker thread reaches its V8 heap limit. The result is one of three, and it depends on when the limit is reached:

1. During the read of the bundle's modules (the `scan` request): a warning, and the build goes on with prune off. This is the message that a large application gave:
   `prune: off, because reading the bundle's modules threw Error [ERR_WORKER_OUT_OF_MEMORY]: Worker terminated due to reaching memory limit: JS heap out of memory, so the build keeps every member of its validators. Set prune: false to build them whole without this warning.`
2. After the scan, when the modules are written again: the build throws an error with the code `ERR_WORKER_OUT_OF_MEMORY` and an empty message.
3. During the first transform of the modules: `Module build failed (from unplugin/dist/rspack/loaders/transform.mjs): Worker terminated due to reaching memory limit: JS heap out of memory`. This one occurs with `prune: false` too.

## Reproduced: yes, with a small heap. Not reproduced: result 1 at the default heap limit.

`npm run repro` makes 200 modules (9.6 MB of source) and runs the build with `NODE_OPTIONS=--max-old-space-size=512`. That gives result 1, the same warning as the large application, in about 6 seconds, on each run.

At the default heap limit (4,288 MB on this machine) the synthetic modules give result 2 or 3 and never result 1. The table in "Measurements" has the numbers. The application where this was first seen has about 29 MB of gzipped JavaScript and got result 1 at the default limit, so its modules are not of the same shape as the synthetic ones.

## Run

```sh
npm install --ignore-scripts
npm run repro
```

Other sizes: `node repro.mjs <modules> <kB per module> <heap MB | default>`, for example `node repro.mjs 1000 50 default` (48 MB of source, about 60 seconds, 6 GB of memory). `npm run heap-limit` prints the heap limit of a worker thread.

The generated modules are in `src/generated`, which git ignores.

## Output of `npm run repro`

```

> repro-03-prune-worker-out-of-memory@0.0.0 repro
> node repro.mjs

200 modules, 9.6 MB of source, heap limit: 512
heap_size_limit 704 MB, plugin options undefined
WARNING: ⚠ prune: off, because reading the bundle's modules threw Error [ERR_WORKER_OUT_OF_MEMORY]: Worker terminated due to reaching memory limit: JS heap out of memory, so the build keeps every member of its validators. Set prune: false to build them whole without this warning.
built in 5.0 s, 1 warnings
RESULT: prune is off

FAIL: the precompiler's worker ran out of memory, and the build went on with prune off
```

`node repro.mjs 200 50 800` (result 2):

```
200 modules, 9.6 MB of source, heap limit: 800
heap_size_limit 992 MB, plugin options undefined
BUILD THREW: code=ERR_WORKER_OUT_OF_MEMORY message="× \n  │"
RESULT: the build failed (ERR_WORKER_OUT_OF_MEMORY)

FAIL: the precompiler's worker ran out of memory, and the build failed
```

## Measurements

Rsbuild 2.3.2, production, one chunk, no minify. Each module is 50 kB of small functions.

| Source | Heap limit | Default options | `prune: false` |
| --- | --- | --- | --- |
| 9.6 MB (200 modules) | 448 MB (`--max-old-space-size=256`) | the build fails | not run |
| 9.6 MB | 704 MB (`=512`) | result 1: warning, prune off | not run |
| 9.6 MB | 792 to 1,216 MB (`=600` to `=1024`) | result 2: `ERR_WORKER_OUT_OF_MEMORY` thrown | not run |
| 9.6 MB | 1,292 MB and more (`=1100`) | ok | ok at the default limit, 1.9 s |
| 38.5 MB (800 modules) | 4,288 MB (default) | ok, 21.5 s, 5.6 GB peak RSS of the process | not run |
| 48.1 MB (1,000) | default | result 2 | not run |
| 55.4 MB (1,150) | default | result 2 | not run |
| 62.7 MB (1,300) | default | result 2 | ok, 17.2 s |
| 77.3 MB (1,600) | default | result 2 | ok, 30.0 s |
| 84.6 MB (1,750) | default | result 3 | not run |
| 96.7 MB (2,000) | default | result 3 | result 3 |

Threshold found: with these modules, a pruned build needs about 110 to 130 MB of worker heap for each MB of source that the plugin transforms (9.6 MB needs between 1,024 and 1,100 MB of old space). At the default limit of 4 GB that is between 38.5 and 48 MB of source. Code in `node_modules` does not count, because the scan does not read the source of dependencies (`builtEntriesOf`, `out/unplugin.js` line 1662).

## Source analysis

- The worker: `out/worker.js` line 124, in `createAsyncPrecompiler`, which the bundler plugin uses (`out/unplugin.js` line 37):
  ```js
  started = new Worker(driverUrl, {
      workerData: { ... },
      transferList: channel ? [channel.resolver] : [],
      execArgv: driverExecArgv
  });
  ```
  There is no `resourceLimits` option. `ark check` uses `createSyncPrecompiler` (line 41), which makes its worker in the same way.
- The limit that applies: the worker's isolate gets V8's default heap limit, or the value of `--max-old-space-size` of the process, because V8 flags are for the whole process. `npm run heap-limit` shows it:
  ```
  node v24.22.1, darwin arm64, 36864 MB RAM
  NODE_OPTIONS=
  main thread heap_size_limit:   4288 MB
  worker thread heap_size_limit: 4288 MB
  worker.resourceLimits: {"maxYoungGenerationSizeMb":192,"maxOldGenerationSizeMb":4096,"codeRangeSizeMb":0,"stackSizeMb":4}
  ```
  With `NODE_OPTIONS=--max-old-space-size=8192` the worker's `heap_size_limit` is 8,384 MB (and `worker.resourceLimits` still shows 4,096). So a larger `--max-old-space-size` is a workaround, although `execArgv` of the worker is filtered (`driverExecArgv`, line 11).
- Where the warning comes from: `out/unplugin.js` line 1725, `unreadMessageOf`, which is the `catch` of the `scan` request for Rspack and webpack (line 517, in `answerBuilt`, on the `finishModules` hook), for Rollup and Vite (line 730) and for esbuild (line 842). It makes a warning from any error.
- Result 2: after the scan, `answerBuilt` calls `rewrittenIn` (line 600), which sends one `transform` request for each module. Those requests have no `catch`, so the error of the worker goes to the bundler as it is.
- One worker holds the analysis of each module of the program for the whole build, so its heap grows with the size of the source.

## Versions

- `@ark/aot` 3.0.4 and `arktype` 3.0.4. 3.0.4 is the newest `@ark/aot` on npm (`npm view @ark/aot version`), so there is no newer version to test.
- Node 24.22.1, npm 11.11.0, macOS (darwin arm64).
- `@rsbuild/core` 2.3.2 and `@rspack/core` 2.3.2.
- The plugin fails on `@rspack/core` 2.3.3 and later for another reason, so this folder must stay on 2.3.2.
