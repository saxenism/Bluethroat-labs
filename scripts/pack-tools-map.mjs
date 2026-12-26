// Optional asset rebuild from the designer's standalone HTML export.
// No parsing or generation of executable code. Run from the repository root.
import sharp from 'sharp'
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync, inflateSync } from 'node:zlib'

const html = await readFile(process.argv[2] || 'preview/3d.html', 'utf8')
const destination = 'public/tools-and-research/world'
await mkdir(destination, { recursive: true })

function unpack(id) {
  const payload = html.split('id="' + id + '">')[1]?.split('</script>')[0]
  if (!payload) throw new Error('Missing ' + id)
  return inflateSync(Buffer.from(payload, 'base64'))
}

// Almost all elevation differences fit in one signed byte. Reserve -128
// for a literal little-endian Int16. The outer coast channel follows unchanged.
function packHeight(source, count) {
  const packed = Buffer.alloc(count * 3)
  let cursor = 0
  for (let i = 0; i < count; i++) {
    const value = source.readInt16LE(i * 2)
    if (value >= -127 && value <= 127) packed[cursor++] = value
    else {
      packed[cursor++] = 128
      packed.writeInt16LE(value, cursor)
      cursor += 2
    }
  }
  return Buffer.concat([packed.subarray(0, cursor), source.subarray(count * 2)])
}

const dir = await mkdtemp(join(tmpdir(), 'tools-map-'))
const payload = {}
try {
  const ids = ['world-json', 'height-bin', 'layers-bin', 'outer-bin']
  for (const id of ids) await writeFile(join(dir, id), unpack(id))
  execFileSync('uv', ['run', 'scripts/expand-tools-map.py', dir], {
    stdio: 'inherit',
  })
  for (const id of ids) payload[id] = await readFile(join(dir, id))
} finally {
  await rm(dir, { recursive: true, force: true })
}
const json = payload['world-json']
const { meta, outer } = JSON.parse(json)
const layers = payload['layers-bin']
// Difference along both axes before compression. Reverse iteration keeps
// the preceding sample intact. The channels form one continuous byte stream.
for (const stride of [meta.NX, 1]) {
  for (let i = layers.length - 1; i >= stride; i--)
    layers[i] -= layers[i - stride]
}
for (const [key, bytes] of Object.entries({
  world: json,
  height: packHeight(payload['height-bin'], meta.NX * meta.NY),
  layers,
  outer: packHeight(payload['outer-bin'], outer.nx * outer.ny),
})) {
  await writeFile(
    destination + '/' + key + '.deflate',
    deflateSync(bytes, { level: 9 })
  )
}
for (const [, id, data] of html.matchAll(
  /"?([\w-]+)"?\s*:\s*"data:image\/webp;base64,([^"]+)"/g
)) {
  await writeFile(destination + '/' + id + '.webp', Buffer.from(data, 'base64'))
}
for (const id of ['grimoire', 'bluetriage']) {
  await sharp('public/tools-and-research/emblems/' + id + '-full.svg')
    .webp({ lossless: true })
    .toFile(destination + '/' + id + '.webp')
}
