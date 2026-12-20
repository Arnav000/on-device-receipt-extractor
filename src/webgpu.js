// WebGPU path: Qwen3-VL-2B (q4f16 ONNX, about 1.4 GB) through transformers.js.
// Follows the processor -> apply_chat_template -> generate flow from transformers.js's Qwen-VL tests.
// Not yet run end to end: see README status.
import { combineSamples } from "./record.js";
import { PROMPT } from "./chrome.js";

const MODEL_ID = "onnx-community/Qwen3-VL-2B-Instruct-ONNX";
const CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4";

export const webgpuSupported = () => "gpu" in navigator;

let loaded = null;
export function load(onProgress = () => {}) {
  loaded ??= (async () => {
    const tf = await import(CDN);
    const processor = await tf.AutoProcessor.from_pretrained(MODEL_ID);
    const model = await tf.AutoModelForImageTextToText.from_pretrained(MODEL_ID, {
      device: "webgpu",
      dtype: "q4f16",
      progress_callback: (p) => p.status === "progress" && onProgress(p.file, p.progress / 100),
    });
    return { tf, processor, model };
  })();
  return loaded;
}

// This path has no schema-constrained decoding, so take the outermost {...} from the answer
// and let parseRecord reject anything that still isn't a record.
function jsonSpan(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return start >= 0 && end > start ? text.slice(start, end + 1) : text;
}

// Qwen-VL turns every 28x28 patch into a vision token, so a full-resolution photo can mean
// thousands of tokens. On an 8 GB laptop GPU, a 1.2 MP receipt lost the WebGPU device and a
// 0.3 MP one ran. Downscale anything above about 0.5 MP.
const MAX_PIXELS = 576 * 864;
async function capPixels(img) {
  const scale = Math.sqrt(MAX_PIXELS / (img.width * img.height));
  return scale >= 1 ? img : await img.resize(Math.round(img.width * scale), Math.round(img.height * scale));
}

export async function extract(image, schema, { samples = 3, onSample = () => {} } = {}) {
  const { tf, processor, model } = await load();
  const raw = [];
  const img = await capPixels(await tf.RawImage.fromBlob(image));
  const conversation = [{
    role: "user",
    content: [
      { type: "image" },
      { type: "text", text: `${PROMPT}\nAnswer with only a JSON object matching this schema:\n${JSON.stringify(schema)}` },
    ],
  }];
  const text = processor.apply_chat_template(conversation, { add_generation_prompt: true });
  const inputs = await processor(text, img);
  // An engine failure (e.g. the GPU device is lost) is not a model answer: let it throw,
  // or the harness would score it as null on every field.
  for (let i = 0; i < samples; i++) {
    onSample(i);
    const ids = await model.generate({ ...inputs, max_new_tokens: 128, do_sample: true, temperature: 0.7 });
    const fresh = ids.slice(null, [inputs.input_ids.dims.at(-1), null]);
    const [answer] = processor.batch_decode(fresh, { skip_special_tokens: true });
    raw.push(jsonSpan(answer));
  }
  return { raw, ...combineSamples(raw) };
}
