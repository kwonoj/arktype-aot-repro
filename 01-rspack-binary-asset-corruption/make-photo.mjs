// Writes src/photo.jpg: a JPEG start marker, then bytes that are not valid UTF-8.
// The bytes come from a fixed seed, so the file is the same on each run.
import { writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

export const photoPath = join(dirname(fileURLToPath(import.meta.url)), "src", "photo.jpg")

export const makePhoto = (size = 65536) => {
	const bytes = Buffer.alloc(size)
	let seed = 0x2545f491
	for (let i = 0; i < size; i++) {
		// xorshift32
		seed ^= seed << 13
		seed ^= seed >>> 17
		seed ^= seed << 5
		bytes[i] = seed & 0xff
	}
	// SOI + APP0 marker at the start, EOI at the end
	bytes.set([0xff, 0xd8, 0xff, 0xe0], 0)
	bytes.set([0xff, 0xd9], size - 2)
	writeFileSync(photoPath, bytes)
	return bytes
}

if (process.argv[1] === fileURLToPath(import.meta.url)) makePhoto()
