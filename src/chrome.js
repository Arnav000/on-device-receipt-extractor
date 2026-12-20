// Chrome Prompt API path. Used by the page and by the batch runner, so both measure the same thing.
import { combineSamples } from "./record.js";

export const PROMPT =
  "Read this receipt. Return the subtotal, tax, total, cash paid and change as plain integers " +
  "in the receipt's currency units, with no separators or currency symbols. " +
  "Use null for any amount the receipt does not show. Do not compute missing values.";

export const CREATE_OPTIONS = {
  expectedInputs: [{ type: "image" }, { type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

export async function availability() {
  if (!("LanguageModel" in self)) return "missing";
  return LanguageModel.availability(CREATE_OPTIONS);
}

let base = null;
// Needs a user click the first time, while the model still has to download.
export async function session(onProgress = () => {}) {
  if (base) return base;
  base = await LanguageModel.create({
    ...CREATE_OPTIONS,
    monitor(m) {
      m.addEventListener("downloadprogress", (e) => onProgress(e.loaded));
    },
  });
  return base;
}

// image: a Blob or File. Each sample runs in a fresh clone so earlier answers don't leak into later ones.
export async function extract(image, schema, { samples = 3, onSample = () => {} } = {}) {
  const s = await session();
  const raw = [];
  for (let i = 0; i < samples; i++) {
    onSample(i);
    const fresh = await s.clone();
    // An engine error is not a model answer: let it throw rather than score it as null.
    try {
      raw.push(await fresh.prompt(
        [{ role: "user", content: [{ type: "text", value: PROMPT }, { type: "image", value: image }] }],
        { responseConstraint: schema },
      ));
    } finally {
      fresh.destroy();
    }
  }
  return { raw, ...combineSamples(raw) };
}
