// Runs `ark check src` with stdout as a file, then as a pipe, and compares
// the number of bytes that arrive.
import { execFileSync, spawnSync } from "node:child_process"
import { closeSync, mkdirSync, openSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { generate } from "./generate.mjs"

const root = dirname(fileURLToPath(import.meta.url))
const ark = join(root, "node_modules", "arktype", "out", "cli.js")
generate()
mkdirSync(join(root, "dist"), { recursive: true })

const toFile = (name, args) => {
	const path = join(root, "dist", name)
	const fd = openSync(path, "w")
	const { status } = spawnSync(process.execPath, [ark, ...args], {
		cwd: root,
		stdio: ["ignore", fd, "inherit"]
	})
	closeSync(fd)
	return { bytes: readFileSync(path), status }
}
const toPipe = args => {
	const { stdout, status } = spawnSync(process.execPath, [ark, ...args], {
		cwd: root,
		stdio: ["ignore", "pipe", "inherit"],
		maxBuffer: 64 * 1024 * 1024
	})
	return { bytes: stdout, status }
}
// the reader starts one second late, so the pipe is full while the CLI writes
const toSlowPipe = args =>
	Number(
		execFileSync("sh", ["-c", `"${process.execPath}" "${ark}" ${args.join(" ")} | (sleep 1; wc -c)`], {
			cwd: root,
			encoding: "utf8"
		}).trim()
	)
const isJson = bytes => {
	try {
		JSON.parse(bytes.toString("utf8"))
		return true
	} catch {
		return false
	}
}

let failed = false
for (const args of [
	["check", "src", "--json"],
	["check", "src"]
]) {
	const file = toFile(args.includes("--json") ? "report.json" : "report.txt", args)
	const pipe = toPipe(args)
	const slow = toSlowPipe(args)
	console.log(`ark ${args.join(" ")}  (exit code ${file.status})`)
	console.log(`  stdout is a file:              ${file.bytes.length} bytes`)
	console.log(`  stdout is a pipe:              ${pipe.bytes.length} bytes`)
	console.log(`  stdout is a pipe, slow reader: ${slow} bytes`)
	if (args.includes("--json"))
		console.log(`  JSON.parse: file ${isJson(file.bytes) ? "ok" : "throws"}, pipe ${isJson(pipe.bytes) ? "ok" : "throws"}`)
	if (pipe.bytes.length !== file.bytes.length || slow !== file.bytes.length) failed = true
}

console.log(
	failed ?
		"\nFAIL: a pipe gets less output than a file"
	:	"\nPASS: a pipe and a file get the same output"
)
process.exit(failed ? 1 : 0)
