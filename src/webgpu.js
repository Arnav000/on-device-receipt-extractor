// WebGPU path: GLM-OCR (fp16 ONNX, about 2.2 GB) through transformers.js. It transcribes the
// receipt and recordFromLines reads the fields from labelled lines.
// Qwen3-VL-2B was the first choice, but on WebGPU its ONNX build collapses on any list-shaped
// output (q4f16, q4 and fp16 all loop on one number), so it read 26 of 165 printed amounts
// (results/README.md). GLM-OCR's q4f16 files don't load (their external data isn't declared in
// the repo's config), so it runs in fp16.
import { combineRenderings } from "./record.js";

const MODEL_ID = "onnx-community/GLM-OCR-ONNX";
// Pinned: 4.3.2 is what the floating @4 tag served for the development runs (results/README.md).
const CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";

export const webgpuSupported = () => "gpu" in navigator;

let loaded = null;
export function load(onProgress = () => {}) {
  loaded ??= (async () => {
    const tf = await import(CDN);
    const processor = await tf.AutoProcessor.from_pretrained(MODEL_ID);
    const model = await tf.AutoModelForImageTextToText.from_pretrained(MODEL_ID, {
      device: "webgpu",
      dtype: "fp16",
      progress_callback: (p) => p.status === "progress" && onProgress(p.file, p.progress / 100),
    });
    return { tf, processor, model };
  })();
  return loaded;
}

// The vision encoder turns every 28x28 patch into a token, so a full-resolution photo can mean
// thousands of tokens. With Qwen3-VL on an 8 GB laptop GPU, a 1.2 MP receipt lost the WebGPU
// device and a 0.3 MP one ran. Downscale anything above about 0.5 MP.
const MAX_PIXELS = 576 * 864;
async function capPixels(img) {
  const scale = Math.sqrt(MAX_PIXELS / (img.width * img.height));
  return scale >= 1 ? img : await img.resize(Math.round(img.width * scale), Math.round(img.height * scale));
}

// GLM-OCR's own task prompt for plain text. A transcript has no line the receipt doesn't
// print, so a missing field stays null instead of becoming 0 (results/webgpu-qwen3vl-12x2-*).
const TRANSCRIBE_PROMPT = "Text Recognition:";

// 716 is the longest transcript that ended on its own on the SROIE development receipts; 512 cut 23
// of 200 short. A looping answer runs to any cap, so a higher one only makes it slower.
export const MAX_NEW_TOKENS = 768;

// Binarise at Otsu's threshold: the grey level that best splits the page into ink and paper.
// It is computed from each image, so nothing here is a tuned constant.
function binarise(tf, img) {
  const grey = img.clone().grayscale(); // grayscale() converts in place
  const histogram = new Array(256).fill(0);
  for (const v of grey.data) histogram[v]++;
  const total = grey.data.length;
  const sumAll = histogram.reduce((s, n, v) => s + n * v, 0);
  let best = 0, threshold = 128, below = 0, sumBelow = 0;
  for (let t = 0; t < 256; t++) {
    below += histogram[t];
    sumBelow += t * histogram[t];
    const above = total - below;
    if (below === 0 || above === 0) continue;
    const between = below * above * (sumBelow / below - (sumAll - sumBelow) / above) ** 2;
    if (between > best) [best, threshold] = [between, t];
  }
  const data = grey.data.map((v) => (v > threshold ? 255 : 0));
  return new tf.RawImage(data, grey.width, grey.height, 1).rgb();
}

// The same page three ways. Fields come from the first; the other two only feed the
// agreement figure combineRenderings (record.js) reports for analysis, which no longer
// counts toward confidence: a parser miss repeats on every rendering. They triple the reading
// time, so they can go once that analysis is done.
const RESCALE = 0.75;
async function renderings(tf, img) {
  const page = await capPixels(img);
  const rescaled = await page.resize(Math.round(page.width * RESCALE), Math.round(page.height * RESCALE));
  return [page, rescaled, binarise(tf, page)];
}

// schema is unused here: the fields come from recordFromLines. Kept so both engines share one
// signature, as is the options object; onSample(i) fires before each rendering is read.
export async function extract(image, schema, { onSample = () => {} } = {}) {
  const { tf, processor, model } = await load();
  const conversation = [{
    role: "user",
    content: [
      { type: "image" },
      { type: "text", text: TRANSCRIBE_PROMPT },
    ],
  }];
  const text = processor.apply_chat_template(conversation, { add_generation_prompt: true });
  const raw = [];
  // An engine failure (e.g. the GPU device is lost) is not a model answer: let it throw,
  // or the harness would score it as null on every field.
  for (const [i, img] of (await renderings(tf, await tf.RawImage.fromBlob(image))).entries()) {
    onSample(i);
    const inputs = await processor(text, img);
    const ids = await model.generate({ ...inputs, max_new_tokens: MAX_NEW_TOKENS, do_sample: false });
    const fresh = ids.slice(null, [inputs.input_ids.dims.at(-1), null]);
    raw.push(processor.batch_decode(fresh, { skip_special_tokens: true })[0]);
  }
  return { raw, ...combineRenderings(raw) };
}
