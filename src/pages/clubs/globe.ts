// Perspective projection of the local equirectangular Earth maps. Both the
// image and its HTML markers use the same camera, measured in Earth radii.
export type Camera = { lat: number; lon: number; zoom: number }
export const india: Camera = { lat: 20, lon: 80, zoom: 0 }
const rad = Math.PI / 180

function lens(camera: Camera) {
  const distance = 1 + .16 * 2 ** -camera.zoom
  return {
    distance,
    focal: Math.sqrt(distance * distance - 1),
    sin: Math.sin(camera.lat * rad),
    cos: Math.cos(camera.lat * rad),
  }
}

export function project(camera: Camera, latitude: number, longitude: number) {
  const { distance, focal, sin, cos } = lens(camera)
  const lat = latitude * rad
  const delta = (longitude - camera.lon) * rad
  const x = Math.cos(lat) * Math.sin(delta)
  const y = Math.sin(lat)
  const z = Math.cos(lat) * Math.cos(delta)
  const depth = y * sin + z * cos
  if (depth < 1 / distance) return null
  const scale = .5 * focal / (distance - depth)
  return { x: .5 + scale * x, y: .5 - scale * (y * cos - z * sin) }
}

// Selections and filter changes reuse the same decoded Earth maps.
const textures = new Map<boolean, Promise<ImageData>>()
export function releaseTextures() {
  textures.clear()
}
export function readTexture(day: boolean) {
  const cached = textures.get(day)
  if (cached) return cached
  const pending = decode(day).catch(error => { textures.delete(day); throw error })
  textures.set(day, pending)
  return pending
}

async function decode(day: boolean) {
  const image = new Image()
  image.src = day ? '/earth/day.jpg' : '/earth/night.jpg'
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')!
  context.drawImage(image, 0, 0)
  const texture = context.getImageData(0, 0, canvas.width, canvas.height)
  canvas.width = 0
  return texture
}

// Draw only on a view change. A smaller backing buffer during a drag keeps
// interaction responsive and avoids a permanent WebGL or animation loop.
export function drawGlobe(canvas: HTMLCanvasElement, texture: ImageData, camera: Camera, size: number, lights?: ImageData) {
  const { distance, focal, sin, cos } = lens(camera)
  const { data, width, height } = texture
  const night = lights?.width === width && lights.height === height ? lights.data : null
  const context = canvas.getContext('2d')!
  canvas.width = canvas.height = size
  const frame = context.createImageData(size, size)
  const pixels = frame.data
  const longitude = camera.lon / 360 + 1.5
  for (let row = 0; row < size; row++) {
    const y = 1 - (2 * row + 1) / size
    for (let col = 0; col < size; col++) {
      const x = (2 * col + 1) / size - 1
      const radius2 = x * x + y * y
      if (radius2 > 1) continue
      // Nearest intersection of the camera ray with the unit sphere.
      const normal = Math.sqrt(1 - radius2)
      const t = focal / (distance + normal)
      const z = distance - focal * t
      const u = longitude + Math.atan2(x * t, z * cos - y * t * sin) / (2 * Math.PI)
      const v = .5 - Math.asin(y * t * cos + z * sin) / Math.PI
      // Bilinear filtering prevents the enlarged texture from breaking into blocks.
      const px = u * width, py = Math.min(height - 1, Math.max(0, v * height))
      const ix = Math.floor(px) % width, iy = Math.floor(py)
      const fx = px % 1, fy = py % 1
      const a = 4 * (iy * width + ix)
      const b = a + (ix === width - 1 ? 4 - width * 4 : 4)
      const dy = iy < height - 1 ? 4 * width : 0
      const dest = 4 * (row * size + col)
      const sun = .36 + .48 * normal + .33 * (y - x)
      const light = night ? .055 + .26 * Math.max(0, sun - .5) : sun
      const air = (1 - normal) ** 2 * (1.2 + .58 * (y - x))
      for (let channel = 0; channel < 3; channel++) {
        const left = a + channel, right = b + channel
        const top = data[left] * (1 - fx) + data[right] * fx
        const bottom = data[left + dy] * (1 - fx) + data[right + dy] * fx
        const value = top * (1 - fy) + bottom * fy
        const colour = channel === 0 ? .78 : channel === 1 ? 1 : 1.2
        pixels[dest + channel] = value * colour * Math.max(.03, light)
          + (night ? night[left] * (channel === 0 ? 1.5 : channel === 1 ? 1.1 : .85) : 0)
          + air * (channel === 0 ? 50 : channel === 1 ? 116 : 185)
      }
      pixels[dest + 3] = 255
    }
  }
  context.putImageData(frame, 0, 0)
}
