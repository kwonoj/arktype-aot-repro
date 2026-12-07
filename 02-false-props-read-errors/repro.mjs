// Runs `ark check --json` on each file of src/cases.
// No file there reads a member of an arktype Type, so each must have 0 errors.
import { spawnSync } from "node:child_process"
import { readdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = dirname(fileURLToPath(import.meta.url))
const ark = join(root, "node_modules", "arktype", "out", "cli.js")
const extraArgs = process.argv.slice(2)

let falsePositives = 0
for (const name of readdirSync(join(root, "src", "cases")).sort()) {
	const file = `src/cases/${name}`
	const { stdout, stderr } = spawnSync(
		process.execPath,
		[ark, "check", file, "--json", ...extraArgs],
		{ cwd: root, encoding: "utf8" }
	)
	let report
	try {
		report = JSON.parse(stdout)
	} catch {
		console.error(`could not read the report for ${file}:\n${stdout}\n${stderr}`)
		process.exit(2)
	}
	const errors = report.diagnostics.filter(d => d.severity === "error")
	falsePositives += errors.length
	console.log(`${errors.length ? "FAIL" : "ok  "}  ${file}  (${errors.length} errors, expected 0)`)
	for (const d of errors)
		console.log(`        ${d.line}:${d.column}  [${d.rule}] ${d.message}\n          ${d.reasons.join(" ")}`)
}

console.log(
	falsePositives ?
		`\nFAIL: ${falsePositives} false errors on values that are not arktype Types`
	:	"\nPASS: no false errors"
)
process.exit(falsePositives ? 1 : 0)
