// Types only: the libraries are over 1 MB, so each loader below imports
// them on first use instead of adding them to every page's download.
import type { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { ObjectDetection } from "@tensorflow-models/coco-ssd";

/**
 * Default hosted MediaPipe assets (Google's CDN). Fine for getting
 * started; for production, download these once and self-host them
 * (same-origin) so tracking doesn't depend on a third-party CDN and
 * so nothing about the candidate's video ever leaves the browser.
 */
export const LOCAL_WASM_BASE = "/wasm";
export const CDN_WASM_BASE =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm";

export const LOCAL_MODEL_ASSET_PATH = "/models/face_landmarker.task";
export const CDN_MODEL_ASSET_PATH =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

/** MediaPipe declares this type but doesn't export it. */
type WasmFileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>;

let sharedLandmarkerPromise: Promise<FaceLandmarker> | null = null;
let sharedCocoSsdPromise: Promise<ObjectDetection> | null = null;
let sharedTfReadyPromise: Promise<void> | null = null;

/** Blendshapes give eye direction/closure; the matrix gives true head angles. */
const LANDMARKER_OPTIONS = {
  runningMode: "VIDEO",
  numFaces: 3,
  outputFaceBlendshapes: true,
  outputFacialTransformationMatrixes: true,
} as const;

async function createLandmarkerWithFallback(
  fileset: WasmFileset,
  modelAssetPath: string
): Promise<FaceLandmarker> {
  const { FaceLandmarker } = await import("@mediapipe/tasks-vision");

  try {
    return await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath,
        delegate: "CPU",
      },
      ...LANDMARKER_OPTIONS,
    });
  } catch (cpuError) {
    console.warn(
      "[MediaPipe] CPU delegate failed, falling back to GPU delegate:",
      cpuError
    );
    return await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath,
        delegate: "GPU",
      },
      ...LANDMARKER_OPTIONS,
    });
  }
}

/**
 * Loads the FaceLandmarker with multi-tier fallback:
 * 1. Local same-origin /wasm + /models/face_landmarker.task (instant, no CORS/CDN block)
 * 2. Public Google / jsDelivr CDN
 * 3. CPU -> GPU delegate fallback (CPU is as fast per frame here, and the GPU
 *    one freezes the page for several seconds on its first frame)
 */
export async function getFaceLandmarker(
  wasmBase?: string,
  modelAssetPath?: string
): Promise<FaceLandmarker> {
  if (!sharedLandmarkerPromise) {
    sharedLandmarkerPromise = (async () => {
      const { FilesetResolver } = await import("@mediapipe/tasks-vision");

      // 1. Try specified custom or local self-hosted assets first
      try {
        const base = wasmBase || LOCAL_WASM_BASE;
        const model = modelAssetPath || LOCAL_MODEL_ASSET_PATH;
        const fileset = await FilesetResolver.forVisionTasks(base);
        return await createLandmarkerWithFallback(fileset, model);
      } catch (localError) {
        console.warn("[MediaPipe] Local/custom assets failed, trying public CDN fallback:", localError);
      }

      // 2. Fallback to public CDN
      const fileset = await FilesetResolver.forVisionTasks(CDN_WASM_BASE);
      return await createLandmarkerWithFallback(fileset, CDN_MODEL_ASSET_PATH);
    })().catch((error) => {
      sharedLandmarkerPromise = null;
      console.error("[MediaPipe] FaceLandmarker initialization failed completely:", error);
      throw error;
    });
  }

  return sharedLandmarkerPromise;
}

/** Keep in step with the installed @tensorflow/tfjs-backend-wasm version. */
const TFJS_WASM_PATH = "/wasm/tfjs/";

/**
 * Prefers WebAssembly over WebGL: on integrated GPUs, WebGL spends
 * 20+ seconds compiling shaders on first use and freezes the page
 * while it does. WebGL (then CPU) remains the fallback.
 */
async function initTensorflow(): Promise<void> {
  const [tf, { setWasmPaths }] = await Promise.all([
    import("@tensorflow/tfjs"),
    import("@tensorflow/tfjs-backend-wasm"),
  ]);
  setWasmPaths(TFJS_WASM_PATH);
  const usingWasm = await tf.setBackend("wasm").catch(() => false);
  if (!usingWasm && !(await tf.setBackend("webgl").catch(() => false))) {
    await tf.setBackend("cpu");
  }
  await tf.ready();
}

/** Prepares TensorFlow.js once; every caller shares the same promise. */
export function getTfReady(): Promise<void> {
  if (!sharedTfReadyPromise) {
    sharedTfReadyPromise = initTensorflow().catch((error) => {
      sharedTfReadyPromise = null;
      throw error;
    });
  }

  return sharedTfReadyPromise!;
}

/**
 * Loads the COCO-SSD object-detection model, used by the (separate)
 * object-detection slice of Phase 9 to spot phones/books/laptops
 * etc. on the desk. Loaded here, during initialization, so the live
 * interview doesn't stall on a model download later - the returned
 * model instance is reused by whichever hook runs detection.
 */
export function getCocoSsdModel(): Promise<ObjectDetection> {
  if (!sharedCocoSsdPromise) {
    sharedCocoSsdPromise = Promise.all([
      import("@tensorflow-models/coco-ssd"),
      getTfReady(),
    ]).then(([cocoSsd]) => cocoSsd.load({ base: "lite_mobilenet_v2" })).catch((error) => {
      sharedCocoSsdPromise = null;
      throw error;
    });
  }

  return sharedCocoSsdPromise!;
}
