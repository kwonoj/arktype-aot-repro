# `@ark/aot` 3.0.4: the precompiler's worker runs out of memory on a large program; the build then prunes nothing, or fails with an empty error

### Report

On a large application the plugin logs this warning in a production build, and the build goes on without pruning:

```
prune: off, because reading the bundle's modules threw Error [ERR_WORKER_OUT_OF_MEMORY]: Worker terminated due to reaching memory limit: JS heap out of memory, so the build keeps every member of its validators. Set prune: false to build them whole without this warning.
```

The worker thread of the precompiler holds the analysis of each module, and its heap use grows with the size of the source that the plugin transforms. With synthetic modules (50 kB of small functions each) I measured about 110 to 130 MB of worker heap for each MB of source in a pruned Rsbuild build. At V8's default limit of about 4 GB that is between 38 and 48 MB of source.

### Repro

Generate 200 modules of 50 kB (9.6 MB), import each from the entry, add one module with `export const Widget = type({ name: "string", size: "number" })`, and build with `precompile.rsbuild()` in production. The heap limit is set low to make the run short:

```
NODE_OPTIONS=--max-old-space-size=512  -> the warning above, the build passes without prune
NODE_OPTIONS=--max-old-space-size=800  -> the build throws: code ERR_WORKER_OUT_OF_MEMORY, message "×"
no flag                                -> ok
```

At the default limit:

```
38.5 MB of source  -> ok (21.5 s, 5.6 GB peak RSS)
48 to 77 MB        -> the build throws: code ERR_WORKER_OUT_OF_MEMORY, message "×"; ok with prune: false
85 to 97 MB        -> Module build failed (from unplugin/dist/rspack/loaders/transform.mjs):
                      Worker terminated due to reaching memory limit: JS heap out of memory
                      (at 97 MB with prune: false too)
```

### What I found

- `out/worker.js`: both workers are made with `new Worker(driverUrl, { workerData, transferList, execArgv })` and no `resourceLimits`, so the worker has V8's default heap limit, or `--max-old-space-size` of the process (the flag applies to worker isolates; a worker reports a `heap_size_limit` of 8,384 MB with `--max-old-space-size=8192`).
- `out/unplugin.js`: the `scan` request has a `catch` (`unreadMessageOf`) that makes the `prune: off` warning from any error. The `transform` requests that follow in `rewrittenIn` have no `catch`, so when the limit is reached a little later the build fails with an error that has no message.
- The scan does not read dependencies in `node_modules`, so only the application's own source counts.

### Suggestions

- Say in the message that the worker reached its heap limit and that `NODE_OPTIONS=--max-old-space-size=<MB>` raises it.
- Give the failure after the scan the same handling as the failure during the scan.
- Reduce what the worker keeps for each module, or let the scan read the modules in parts.

### Versions

`@ark/aot` 3.0.4, `arktype` 3.0.4, `@rsbuild/core` 2.3.2, `@rspack/core` 2.3.2, Node 24.22.1, macOS arm64 with 36 GB of memory.
