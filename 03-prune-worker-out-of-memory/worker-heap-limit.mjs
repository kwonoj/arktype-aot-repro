// Prints the V8 heap limit of the main thread and of a worker thread that is
// made as @ark/aot makes its precompiler thread: `new Worker(url)` with no
// `resourceLimits` option.
import { getHeapStatistics } from "node:v8"
import { totalmem } from "node:os"
import { isMainThread, parentPort, Worker } from "node:worker_threads"

const mb = bytes => `${Math.round(bytes / 1024 / 1024)} MB`

if (isMainThread) {
	console.log(`node ${process.version}, ${process.platform} ${process.arch}, ${mb(totalmem())} RAM`)
	console.log(`NODE_OPTIONS=${process.env.NODE_OPTIONS ?? ""}`)
	console.log(`main thread heap_size_limit:   ${mb(getHeapStatistics().heap_size_limit)}`)
	const worker = new Worker(new URL(import.meta.url))
	worker.on("message", limit => {
		console.log(`worker thread heap_size_limit: ${mb(limit)}`)
		console.log(`worker.resourceLimits: ${JSON.stringify(worker.resourceLimits)}`)
	})
} else parentPort.postMessage(getHeapStatistics().heap_size_limit)
