import { getTfReady } from "./visionModels";

const MODEL_URI = "/models/face-api";

/** Standard threshold for this 128-value descriptor: further apart = different people. */
export const MATCH_DISTANCE = 0.6;
/** Consecutive mismatching samples before it's reported. */
export const MISMATCHES_TO_REPORT = 3;

type FaceApi = typeof import("@vladmandic/face-api/dist/face-api.esm-nobundle.js");
type FaceInput = HTMLVideoElement | HTMLImageElement | HTMLCanvasElement;

let sharedFaceApi: Promise<FaceApi> | null = null;

/** Loads the self-hosted face-recognition model (~12 MB) once, on demand. */
export function getFaceRecognizer(): Promise<FaceApi> {
  sharedFaceApi ??= (async () => {
    // The "nobundle" build shares the app's TensorFlow.js; a second copy
    // clashes with it. Ready first, so it keeps the backend already chosen.
    await getTfReady();
    const faceapi = await import("@vladmandic/face-api/dist/face-api.esm-nobundle.js");
    await Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URI),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URI),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URI),
    ]);
    return faceapi;
  })().catch((error) => {
    sharedFaceApi = null;
    throw error;
  });

  return sharedFaceApi;
}

/** One descriptor per face found in the picture. */
export async function describeFaces(input: FaceInput): Promise<Float32Array[]> {
  const faceapi = await getFaceRecognizer();
  const faces = await faceapi
    // Not the tiny detector: it misses clear faces outright.
    .detectAllFaces(input, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  return faces.map((face) => face.descriptor);
}

export async function describeFacesInDataUrl(dataUrl: string): Promise<Float32Array[]> {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  return describeFaces(image);
}

export function descriptorDistance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += (a[i] - b[i]) ** 2;
  }
  return Math.sqrt(sum);
}

/**
 * Accumulates comparisons. A single bad sample (blur, odd lighting)
 * never counts as a mismatch; it takes several in a row.
 */
export class IdentityMatcher {
  private mismatches: number[] = [];

  /** Returns a 0-1 confidence when a mismatch should be reported, else null. */
  add(distance: number): number | null {
    if (distance <= MATCH_DISTANCE) {
      this.mismatches = [];
      return null;
    }

    this.mismatches.push(distance);
    if (this.mismatches.length < MISMATCHES_TO_REPORT) {
      return null;
    }

    const average = this.mismatches.reduce((a, b) => a + b, 0) / this.mismatches.length;
    this.mismatches = [];

    // 0.5 at the threshold, rising to 0.95 for clearly different faces.
    return Math.min(0.95, 0.5 + (average - MATCH_DISTANCE) * 1.5);
  }
}
