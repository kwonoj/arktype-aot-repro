// src/build, src/out, src/dist and src/forms each hold the same schema.ts,
// which has one definition that throws a ParseError. src/index.ts imports all
// four. `ark check src` must report four errors.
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
	return stdout
}

run("src")
run("src/build/schema.ts")
run("src/build")

const report = JSON.parse(
	spawnSync(process.execPath, [ark, "check", "src", "--json"], { cwd: root, encoding: "utf8" }).stdout
)
const reported = report.diagnostics.map(diagnostic => diagnostic.file)
const expected = ["build", "dist", "forms", "out"].map(dir => `src/${dir}/schema.ts`)
const missing = expected.filter(file => !reported.includes(file))
console.log(`ark check src --json: files ${report.files}, sites ${report.sites}, errors ${report.errors}`)
console.log(`reported: ${reported.join(", ")}`)
console.log(
	missing.length ?
		`FAIL: no report for ${missing.join(", ")}`
	:	"PASS: each of the four files is reported"
)
process.exit(missing.length ? 1 : 0)
