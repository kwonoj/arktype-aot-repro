// src/widgets/Download.tsx is a directory. `ark check src` must check the
// scripts in src, as `ark check` and `ark check "src/**/*.{ts,tsx}"` do.
import { spawnSync } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = dirname(fileURLToPath(import.meta.url))
const ark = join(root, "node_modules", "arktype", "out", "cli.js")

const run = (...args) => {
	const { status, stdout, stderr } = spawnSync(process.execPath, [ark, "check", ...args], {
		cwd: root,
		encoding: "utf8"
	})
	console.log(`$ ark check ${args.join(" ")}\n${(stdout + stderr).trimEnd()}\n(exit code ${status})\n`)
	return { status, output: stdout + stderr }
}

run()
run("src/**/*.{ts,tsx}")
const folder = run("src")

const failed = folder.status !== 0 || folder.output.includes("EISDIR")
console.log(
	failed ?
		"FAIL: `ark check src` stops with EISDIR, because src/widgets/Download.tsx is a directory"
	:	"PASS: `ark check src` checks the folder"
)
process.exit(failed ? 1 : 0)
