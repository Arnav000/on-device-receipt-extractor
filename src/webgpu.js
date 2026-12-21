// WebGPU path: Qwen3-VL-2B (q4f16 ONNX, about 1.4 GB) through transformers.js.
// Follows the processor -> apply_chat_template -> generate flow from transformers.js's Qwen-VL tests.
import { combineSamples, recordFromLines } from "./record.js";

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

// Qwen-VL turns every 28x28 patch into a vision token, so a full-resolution photo can mean
// thousands of tokens. On an 8 GB laptop GPU, a 1.2 MP receipt lost the WebGPU device and a
// 0.3 MP one ran. Downscale anything above about 0.5 MP.
const MAX_PIXELS = 576 * 864;
async function capPixels(img) {
  const scale = Math.sqrt(MAX_PIXELS / (img.width * img.height));
  return scale >= 1 ? img : await img.resize(Math.round(img.width * scale), Math.round(img.height * scale));
}

// Asked for JSON, with a schema, an all-null template or "only the lines it prints", the 2B
// model filled all five fields every time, writing 0 or another field's amount for lines the
// receipt doesn't print (results/webgpu-qwen3vl-12x2-*). Asked to copy the printed lines, it
// leaves absent lines out. So it transcribes, and recordFromLines reads the fields.
const TRANSCRIBE_PROMPT =
  "Copy the lines at the bottom of this receipt, from the first subtotal or total line down, " +
  "exactly as printed, one line each.";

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
    const ids = await model.generate({ ...inputs, max_new_tokens: 200, do_sample: true, temperature: 0.7 });
    const fresh = ids.slice(null, [inputs.input_ids.dims.at(-1), null]);
    const [answer] = processor.batch_decode(fresh, { skip_special_tokens: true });
    raw.push(answer);
    records.push(recordFromLines(answer));
  }
  return { raw, ...combineSamples(records) };
}
