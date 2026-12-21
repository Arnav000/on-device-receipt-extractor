// WebGPU path: GLM-OCR (fp16 ONNX, about 2.2 GB) through transformers.js. It transcribes the
// receipt and recordFromLines reads the fields from labelled lines.
// Qwen3-VL-2B was the first choice, but on WebGPU its ONNX build collapses on any list-shaped
// output (q4f16, q4 and fp16 all loop on one number), so it read 26 of 165 printed amounts
// (results/README.md). GLM-OCR's q4f16 files don't load (their external data isn't declared in
// the repo's config), so it runs in fp16.
import { combineSamples, recordFromLines } from "./record.js";

const MODEL_ID = "onnx-community/GLM-OCR-ONNX";
const CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4";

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

// schema is unused here: the fields come from recordFromLines. Kept so both engines share one signature.
export async function extract(image, schema, { samples = 3, onSample = () => {} } = {}) {
  const { tf, processor, model } = await load();
  const raw = [];
  const records = [];
  const img = await capPixels(await tf.RawImage.fromBlob(image));
  const conversation = [{
    role: "user",
    content: [
      { type: "image" },
      { type: "text", text: TRANSCRIBE_PROMPT },
    ],
  }];
  const text = processor.apply_chat_template(conversation, { add_generation_prompt: true });
  const inputs = await processor(text, img);
  // An engine failure (e.g. the GPU device is lost) is not a model answer: let it throw,
  // or the harness would score it as null on every field.
  for (let i = 0; i < samples; i++) {
    onSample(i);
    const ids = await model.generate({ ...inputs, max_new_tokens: 512, do_sample: true, temperature: 0.7 });
    const fresh = ids.slice(null, [inputs.input_ids.dims.at(-1), null]);
    const [answer] = processor.batch_decode(fresh, { skip_special_tokens: true });
    raw.push(answer);
    records.push(recordFromLines(answer));
  }
  return { raw, ...combineSamples(records) };
}
