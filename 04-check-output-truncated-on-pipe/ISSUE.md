# `@ark/aot` 3.0.4: `ark check` output is cut at 64 kB when stdout is a pipe and the check has errors

### Report

When the report is larger than the pipe buffer and the check exits with code 1, a pipe gets only the first part of the report. `--json` output is cut at 65,536 bytes each time, so it is not valid JSON. A redirect to a file gets the full report.

### Repro

Make a report larger than 64 kB that has an error, for example 20 files with 20 lines each of:

```ts
export const Field0 = type({ name: "strin" })
```

```
$ npx arktype check src --json > report.json; wc -c < report.json
189567
$ npx arktype check src --json | wc -c
65536
$ npx arktype check src > report.txt; wc -c < report.txt
101101
$ npx arktype check src | (sleep 1; wc -c)
65436
$ npx arktype check src --json --fail-under 0 | wc -c
189567
```

### Cause

`out/cli.js` ends with `console.log(...)` and then `process.exit(1)` when the report has errors. A write to a full pipe is queued, and `process.exit()` drops the queue. With `--fail-under 0` the process does not call `process.exit` and the output is complete.

A fix: set `process.exitCode = 1` and do not call `process.exit`, or exit in the callback of the last write.

### Versions

`@ark/aot` 3.0.4, `arktype` 3.0.4, Node 24.22.1, macOS arm64. Not tested on Linux.
