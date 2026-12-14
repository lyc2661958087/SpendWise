export function loadImage(src: string) {
  const img = new Image()
  img.src = src
  return img.decode().then(() => img)
}

export type Crop = { x: number; y: number; w: number; h: number }
export const fullCrop: Crop = { x: 0, y: 0, w: 100, h: 100 }

export function transformImage(img: HTMLImageElement, rotation: number, crop: Crop, max = 2400) {
  const ratio = Math.min(1, max / Math.max(img.width, img.height))
  const width = Math.round(img.width * ratio)
  const height = Math.round(img.height * ratio)
  const rotated = document.createElement('canvas')
  const sideways = rotation % 180 !== 0
  rotated.width = sideways ? height : width
  rotated.height = sideways ? width : height
  const context = rotated.getContext('2d')!
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, rotated.width, rotated.height)
  context.translate(rotated.width / 2, rotated.height / 2)
  context.rotate(rotation * Math.PI / 180)
  context.drawImage(img, -width / 2, -height / 2, width, height)
  const output = document.createElement('canvas')
  output.width = Math.max(1, Math.round(rotated.width * crop.w / 100))
  output.height = Math.max(1, Math.round(rotated.height * crop.h / 100))
  output.getContext('2d')!.drawImage(rotated, -Math.round(rotated.width * crop.x / 100), -Math.round(rotated.height * crop.y / 100))
  return output
}

export async function evidencePhoto(file: File) {
  const url = URL.createObjectURL(file)
  try {
    return transformImage(await loadImage(url), 0, fullCrop, 800).toDataURL('image/jpeg', .78)
  } finally {
    URL.revokeObjectURL(url)
  }
}
