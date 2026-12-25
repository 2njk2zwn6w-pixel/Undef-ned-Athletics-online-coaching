/** Reads the files described in docs/FORMAT.md. */

export type Sex = 'male' | 'female'
export type Vec3 = [number, number, number]

export interface Framing {
  center: Vec3
  from: Vec3
  height: number
  width: number
  radius?: number
}

export interface Header {
  layout: Record<string, [offset: number, bytes: number]>
  counts: number[]
  colors: number[]
}

export interface ClipHeader extends Header {
  rig: string
  rigHash: string
  fps: number
  steps: number[][]
  paths: Record<string, string>
  offsets?: string[]
  timings?: Record<string, string>
  overheadSwitch?: string
  prop?: string
  propJoints?: string[]
  stationary?: string
  /** Machines that stand still: name, position, and turn as a quaternion. */
  pieces?: [string, number, number, number, number, number, number, number][]
  /** Machine parts that move as they are. Their places are in the section `<path>Rigid`. */
  rigid?: string[]
  parts?: number[][]
  /** Height of a water surface. */
  water?: number
  shadows?: [number, number, number, number][]
  bounds?: [Vec3, Vec3]
  camera: Framing
  guides?: Record<string, Framing>
}

export interface RigHeader extends Header {
  joints: string[]
}

type Numbers = Float32Array | Uint16Array | Uint8Array
type Maker<T extends Numbers> = {
  new (buffer: ArrayBuffer, offset: number, length: number): T
  BYTES_PER_ELEMENT: number
}

export class Asset<H extends Header = Header> {
  constructor(
    readonly header: H,
    private readonly bytes: ArrayBuffer,
    private readonly start = 0,
  ) {}

  has(key: string) {
    return key in this.header.layout
  }

  array<T extends Numbers>(key: string, Type: Maker<T>): T {
    const span = this.header.layout[key]
    if (!span) throw new Error(`Missing section "${key}"`)
    const [offset, size] = span
    const from = this.start + offset
    if (offset < 0 || from + size > this.bytes.byteLength || size % Type.BYTES_PER_ELEMENT) {
      throw new Error(`Damaged section "${key}"`)
    }
    return new Type(this.bytes, from, size / Type.BYTES_PER_ELEMENT)
  }

  floats(key: string) {
    return this.array(key, Float32Array)
  }
}

/** A clip is one file: "TTF1", the payload offset, a JSON header, the payload. */
export function readClip(bytes: ArrayBuffer): Asset<ClipHeader> {
  const view = new DataView(bytes)
  if (bytes.byteLength < 16 || view.getUint32(0) !== 0x54544631) throw new Error('Not a TTF1 clip')
  const start = view.getUint32(4, true)
  if (start < 16 || start % 16 || start >= bytes.byteLength) throw new Error('Damaged TTF1 clip')
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 8, start - 8))) as ClipHeader
  return new Asset(header, bytes, start)
}

async function get(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} for ${url}`)
  return response
}

/** Shared bounded caches across canvases: one request per asset, even while prefetching. */
export class AssetCache<T> {
  private readonly entries = new Map<string, Promise<T>>()
  constructor(private readonly limit: number) {}
  get(key: string, load: () => Promise<T>): Promise<T> {
    const cached = this.entries.get(key)
    if (cached) {
      this.entries.delete(key)
      this.entries.set(key, cached)
      return cached
    }
    const request = Promise.resolve().then(load)
    this.entries.set(key, request)
    while (this.entries.size > this.limit) this.entries.delete(this.entries.keys().next().value!)
    void request.catch(() => {
      if (this.entries.get(key) === request) this.entries.delete(key)
    })
    return request
  }
}

const clips = new AssetCache<Asset<ClipHeader>>(16)
const shared = new AssetCache<Asset>(32)

/** Fetches clips and reuses rigs and equipment across exercise and canvas changes. */
export class Library {
  constructor(readonly base: string) {}

  async clip(id: string, sex: Sex, signal?: AbortSignal) {
    signal?.throwIfAborted()
    const url = `${this.base}/clips/${id}-${sex}.bin`
    const clip = await clips.get(url, async () => readClip(await (await get(url)).arrayBuffer()))
    signal?.throwIfAborted()
    return clip
  }

  rig(name: string) {
    return this.pair('rigs', name) as Promise<Asset<RigHeader>>
  }

  equipment(name: string) {
    return this.pair('equipment', name)
  }

  skin(sex: Sex) {
    return `${this.base}/skins/${sex}.jpg`
  }

  /** Warm only the intended exercise; no bulk download of the catalog. */
  async prepare(id: string, sex: Sex) {
    const { header: h } = await this.clip(id, sex)
    const parts = [...(h.pieces ?? []).map(p => p[0]), ...(h.rigid ?? []), h.prop, h.stationary]
    await Promise.all([this.rig(h.rig), ...[...new Set(parts.filter((p): p is string => Boolean(p)))].map(name => this.equipment(name))])
  }

  private pair(folder: string, name: string) {
    const path = `${this.base}/${folder}/${name}`
    return shared.get(path, async () => {
      const [header, bytes] = await Promise.all([
        get(`${path}.json`).then((r) => r.json() as Promise<Header>),
        get(`${path}.bin`).then((r) => r.arrayBuffer()),
      ])
      return new Asset(header, bytes)
    })
  }
}
