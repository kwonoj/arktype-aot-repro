# 04: `ark check` output is cut at 64 kB when stdout is a pipe

## Expected

`ark check src | cat` and `ark check src --json | jq .` get the full report, as `ark check src > report.txt` does.

## Actual

When the report has an error (exit code 1) and is larger than the pipe buffer (65,536 bytes on macOS), a pipe gets only a part of it.

- `--json`: always cut, at 65,536 bytes (sometimes 131,072). The result is not valid JSON.
- The text report: cut when the reader is slower than the CLI, for example `ark check src | (sleep 1; wc -c)`. With a fast reader such as `| wc -c` it was complete in most runs.

A redirect to a file gets the full report.

## Run

```sh
npm install --ignore-scripts
npm run repro
```

The script writes 20 files with 20 definitions each into `src/generated`. Each definition has a typo (`"strin"`) that `ark check` reports as a ParseError, which makes a text report of 101,101 bytes and a JSON report of 189,567 bytes. It then runs `ark check src --json` and `ark check src` with stdout as a file, as a pipe, and as a pipe with a reader that starts one second late.

By hand, after one run of the script:

```sh
npx arktype check src --json > dist/report.json; wc -c < dist/report.json   # 189567
npx arktype check src --json | wc -c                                        # 65536
npx arktype check src | (sleep 1; wc -c)                                    # about 65436
```

## Output

```

> repro-04-check-output-truncated-on-pipe@0.0.0 repro
> node repro.mjs

ark check src --json  (exit code 1)
  stdout is a file:              189567 bytes
  stdout is a pipe:              65536 bytes
  stdout is a pipe, slow reader: 65536 bytes
  JSON.parse: file ok, pipe throws
ark check src  (exit code 1)
  stdout is a file:              101101 bytes
  stdout is a pipe:              101101 bytes
  stdout is a pipe, slow reader: 65436 bytes

FAIL: a pipe gets less output than a file
```

## Cause

`node_modules/@ark/aot/out/cli.js`, the last lines (243 to 262):

```js
if (values.json) {
    console.log(JSON.stringify({ ... }, null, 2));
}
else
    for (const line of report.lines)
        console.log(line);
// any error fails a build, unless --fail-under holds the project to a rate
if (failUnder === undefined ?
    report.errors
    : report.rate < failUnder || report.errorsOutsideSites)
    process.exit(1);
```

`process.exit(1)` runs immediately after the writes. A write to a pipe that is full is queued in the process, and `process.exit()` drops the queue. The cut occurs only on the path that calls `process.exit(1)`: `npx arktype check src --json --fail-under 0 | wc -c` does not call it and prints the full 189,567 bytes.

A fix: set `process.exitCode = 1` and let the process end, or call `process.exit(1)` in the callback of the last `process.stdout.write`. The other `process.exit` calls in `cli.js` after a `console.log` or `console.error` (lines 22 to 33, 233) have the same problem for long messages.

## Versions

- `@ark/aot` 3.0.4 and `arktype` 3.0.4. 3.0.4 is the newest `@ark/aot` on npm (`npm view @ark/aot version`), so there is no newer version to test.
- Node 24.22.1, npm 11.11.0, macOS (darwin arm64).
- Tested on macOS only. On Linux a write to a pipe from Node is synchronous, so the result there is possibly different.
