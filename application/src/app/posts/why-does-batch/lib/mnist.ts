const IMAGE_SIZE = 784
const NUM_CLASSES = 10
// Load 20,000 real MNIST digits from the 65,000-image sprite (15,000 train + 5,000 test).
// This is ~3x faster to decode and uses ~3x less RAM than all 65,000 while providing
// zero-repeat mini-batches across all browser training runs.
const NUM_LOADED_ELEMENTS = 20000
const NUM_TRAIN_ELEMENTS = 15000
const NUM_TEST_ELEMENTS = NUM_LOADED_ELEMENTS - NUM_TRAIN_ELEMENTS
const CHUNK_SIZE = 2500

const MNIST_IMAGES_SPRITE_PATH =
  'https://storage.googleapis.com/learnjs-data/model-builder/mnist_images.png'
const MNIST_LABELS_PATH =
  'https://storage.googleapis.com/learnjs-data/model-builder/mnist_labels_uint8'

export interface RawBatch {
  images: Float32Array
  labels: Float32Array
  size: number
}

function createShuffledIndices(size: number): Uint32Array {
  const indices = new Uint32Array(size)
  for (let i = 0; i < size; i++) indices[i] = i
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = indices[i]
    indices[i] = indices[j]
    indices[j] = tmp
  }
  return indices
}

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve())
    } else {
      setTimeout(resolve, 0)
    }
  })
}

export class MnistDataset {
  private trainImages!: Float32Array
  private testImages!: Float32Array
  private trainLabels!: Uint8Array
  private testLabels!: Uint8Array
  private trainIndices!: Uint32Array
  private testIndices!: Uint32Array
  private trainCursor = 0
  private testCursor = 0
  private loaded = false

  async load(onProgress?: (pct: number, message: string) => void): Promise<void> {
    if (this.loaded) {
      onProgress?.(100, 'MNIST cached')
      return
    }

    onProgress?.(5, 'Downloading MNIST sprite & labels…')

    const imgPromise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () =>
        reject(new Error('Failed to load MNIST image sprite from Google Cloud Storage.'))
      img.src = MNIST_IMAGES_SPRITE_PATH
    })

    const labelsPromise = fetch(MNIST_LABELS_PATH).then((res) => {
      if (!res.ok) {
        throw new Error(`Failed to fetch MNIST labels (HTTP ${res.status}).`)
      }
      return res.arrayBuffer()
    })

    const [img, labelsBuf] = await Promise.all([imgPromise, labelsPromise])
    onProgress?.(45, 'Decoding 20,000 handwritten digits…')

    const datasetImages = new Float32Array(NUM_LOADED_ELEMENTS * IMAGE_SIZE)
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = CHUNK_SIZE
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context to decode MNIST.')
    }

    const totalChunks = NUM_LOADED_ELEMENTS / CHUNK_SIZE
    for (let chunk = 0; chunk < totalChunks; chunk++) {
      ctx.drawImage(
        img,
        0,
        chunk * CHUNK_SIZE,
        img.naturalWidth,
        CHUNK_SIZE,
        0,
        0,
        canvas.width,
        canvas.height,
      )
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const baseOffset = chunk * CHUNK_SIZE * IMAGE_SIZE
      const pixels = imageData.data
      const count = pixels.length / 4
      for (let j = 0; j < count; j++) {
        datasetImages[baseOffset + j] = pixels[j * 4] / 255
      }
      const pct = 45 + Math.round(((chunk + 1) / totalChunks) * 50)
      onProgress?.(pct, `Decoding digits (${((chunk + 1) * CHUNK_SIZE).toLocaleString()} / ${NUM_LOADED_ELEMENTS.toLocaleString()})…`)
      await yieldFrame()
    }

    const allLabels = new Uint8Array(labelsBuf)
    this.trainImages = datasetImages.subarray(0, NUM_TRAIN_ELEMENTS * IMAGE_SIZE)
    this.testImages = datasetImages.subarray(
      NUM_TRAIN_ELEMENTS * IMAGE_SIZE,
      NUM_LOADED_ELEMENTS * IMAGE_SIZE,
    )
    this.trainLabels = allLabels.subarray(0, NUM_TRAIN_ELEMENTS * NUM_CLASSES)
    this.testLabels = allLabels.subarray(
      NUM_TRAIN_ELEMENTS * NUM_CLASSES,
      NUM_LOADED_ELEMENTS * NUM_CLASSES,
    )

    this.reshuffle()
    this.loaded = true
    onProgress?.(100, 'MNIST ready')
  }

  reshuffle(): void {
    this.trainIndices = createShuffledIndices(NUM_TRAIN_ELEMENTS)
    this.testIndices = createShuffledIndices(NUM_TEST_ELEMENTS)
    this.trainCursor = 0
    this.testCursor = 0
  }

  nextTrainBatch(batchSize: number): RawBatch {
    return this.sliceBatch(
      batchSize,
      this.trainImages,
      this.trainLabels,
      () => {
        const idx = this.trainIndices[this.trainCursor]
        this.trainCursor = (this.trainCursor + 1) % this.trainIndices.length
        return idx
      },
    )
  }

  nextTestBatch(batchSize: number): RawBatch {
    return this.sliceBatch(
      batchSize,
      this.testImages,
      this.testLabels,
      () => {
        const idx = this.testIndices[this.testCursor]
        this.testCursor = (this.testCursor + 1) % this.testIndices.length
        return idx
      },
    )
  }

  private sliceBatch(
    batchSize: number,
    images: Float32Array,
    labels: Uint8Array,
    nextIdx: () => number,
  ): RawBatch {
    const outImages = new Float32Array(batchSize * IMAGE_SIZE)
    const outLabels = new Float32Array(batchSize * NUM_CLASSES)

    for (let i = 0; i < batchSize; i++) {
      const idx = nextIdx()
      const imgStart = idx * IMAGE_SIZE
      outImages.set(images.subarray(imgStart, imgStart + IMAGE_SIZE), i * IMAGE_SIZE)
      const lblStart = idx * NUM_CLASSES
      for (let c = 0; c < NUM_CLASSES; c++) {
        outLabels[i * NUM_CLASSES + c] = labels[lblStart + c]
      }
    }

    return { images: outImages, labels: outLabels, size: batchSize }
  }
}

let cachedDataset: MnistDataset | null = null
let pendingLoad: Promise<MnistDataset> | null = null

export async function getMnistDataset(
  onProgress?: (pct: number, message: string) => void,
): Promise<MnistDataset> {
  if (cachedDataset) {
    onProgress?.(100, 'MNIST cached')
    return cachedDataset
  }
  if (!pendingLoad) {
    const ds = new MnistDataset()
    pendingLoad = ds
      .load(onProgress)
      .then(() => {
        cachedDataset = ds
        return ds
      })
      .catch((err) => {
        pendingLoad = null
        throw err
      })
  }
  return pendingLoad
}
