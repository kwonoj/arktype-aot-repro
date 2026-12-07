// Builds src/index.js two times, without and with the @ark/aot plugin, and
// compares the emitted photo.jpg with the source file.
// Usage: node repro.mjs rsbuild | rspack
import { createHash } from "node:crypto"
import { readdirSync, readFileSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { precompile } from "@ark/aot/unplugin"
import { makePhoto } from "./make-photo.mjs"

const root = dirname(fileURLToPath(import.meta.url))
const bundler = process.argv[2] ?? "rsbuild"
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex")

const buildWithRsbuild = async (outDir, withPlugin) => {
	const { createRsbuild } = await import("@rsbuild/core")
	const rsbuild = await createRsbuild({
		cwd: root,
		config: {
			source: { entry: { index: "./src/index.js" } },
			output: {
				distPath: { root: outDir },
				// emit the file, do not inline it as a data URI
				dataUriLimit: 0
			},
			logLevel: "warn",
			plugins: withPlugin ? [precompile.rsbuild()] : []
		}
	})
	const { close } = await rsbuild.build()
	await close()
}

const buildWithRspack = async (outDir, withPlugin) => {
	const { rspack } = await import("@rspack/core")
	const compiler = rspack({
		context: root,
		mode: "production",
		entry: "./src/index.js",
		output: { path: join(root, outDir), clean: true },
		module: { rules: [{ test: /\.jpg$/, type: "asset/resource" }] },
		plugins: withPlugin ? [precompile.rspack()] : []
	})
	await new Promise((resolve, reject) =>
		compiler.run((error, stats) => {
			if (error) return reject(error)
			if (stats.hasErrors()) return reject(new Error(stats.toString("errors-only")))
			compiler.close(closeError => (closeError ? reject(closeError) : resolve()))
		})
	)
}

const build = bundler === "rspack" ? buildWithRspack : buildWithRsbuild

const emittedPhotoIn = outDir => {
	const dir = join(root, outDir)
	const name = readdirSync(dir, { recursive: true }).find(file => file.endsWith(".jpg"))
	if (!name) throw new Error(`no .jpg was emitted in ${outDir}`)
	return readFileSync(join(dir, name))
}

const source = makePhoto()
console.log(`bundler: ${bundler}`)
console.log(`source          ${source.length} bytes  sha256 ${sha256(source)}`)

let failed = false
for (const [label, outDir, withPlugin] of [
	["without plugin", "dist/without-plugin", false],
	["with plugin   ", "dist/with-plugin", true]
]) {
	rmSync(join(root, outDir), { recursive: true, force: true })
	await build(outDir, withPlugin)
	const emitted = emittedPhotoIn(outDir)
	const same = emitted.equals(source)
	failed ||= !same
	console.log(
		`${label}  ${emitted.length} bytes  sha256 ${sha256(emitted)}  ${same ? "identical" : "DIFFERENT"}`
	)
	if (!same) {
		// what a UTF-8 decode and encode of the source bytes gives
		const roundTrip = Buffer.from(source.toString("utf8"), "utf8")
		console.log(
			`                equal to Buffer.from(source.toString("utf8")): ${emitted.equals(roundTrip)} (${roundTrip.length} bytes)`
		)
	}
}

console.log(
	failed ?
		"\nFAIL: the emitted asset is not the source file when the @ark/aot plugin is on"
	:	"\nPASS: the emitted asset is the source file in both builds"
)
process.exit(failed ? 1 : 0)
