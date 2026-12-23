// Pillow's bicubic resize, ported exactly, for the evaluation's resize measurement only. The
// shipped path (src/webgpu.js) resizes through transformers.js, whose RawImage.resize draws to a
// canvas in the browser and ignores the requested filter. The reference Python processor for
// GLM-OCR resizes with Pillow's BICUBIC, so this is the resize the model was trained against.
//
// Port of Pillow's src/libImaging/Resample.c for 8-bit images: a separable convolution with the
// bicubic kernel (a = -0.5) whose support widens with the downscale factor (so it antialiases),
// coefficients in fixed point with 22 fractional bits, horizontal pass first into an 8-bit
// intermediate, then vertical. test/harness.test.mjs checks it against Pillow's own output.

const PRECISION_BITS = 32 - 8 - 2;
const ONE = 2 ** PRECISION_BITS;
const HALF = 2 ** (PRECISION_BITS - 1);

function bicubicFilter(x) {
  const a = -0.5;
  x = Math.abs(x);
  if (x < 1) return ((a + 2) * x - (a + 3)) * x * x + 1;
  if (x < 2) return (((x - 5) * x + 8) * x - 4) * a;
  return 0;
}

// Integer coefficients for resampling inSize samples to outSize (precompute_coeffs and
// normalize_coeffs_8bpc in Resample.c).
function coefficients(inSize, outSize) {
  const scale = inSize / outSize;
  const filterscale = Math.max(scale, 1);
  const support = 2 * filterscale;
  const ss = 1 / filterscale;
  const bounds = [];
  for (let xx = 0; xx < outSize; xx++) {
    const center = (xx + 0.5) * scale;
    let xmin = Math.trunc(center - support + 0.5);
    if (xmin < 0) xmin = 0;
    let xmax = Math.trunc(center + support + 0.5);
    if (xmax > inSize) xmax = inSize;
    xmax -= xmin;
    const k = new Float64Array(xmax);
    let ww = 0;
    for (let x = 0; x < xmax; x++) {
      const w = bicubicFilter((x + xmin - center + 0.5) * ss);
      k[x] = w;
      ww += w;
    }
    const kk = new Float64Array(xmax);
    for (let x = 0; x < xmax; x++) {
      const v = ww === 0 ? k[x] : k[x] / ww;
      kk[x] = v < 0 ? Math.trunc(-0.5 + v * ONE) : Math.trunc(0.5 + v * ONE);
    }
    bounds.push({ xmin, kk });
  }
  return bounds;
}

const clip8 = (ss) => {
  const v = Math.floor(ss / ONE);
  return v < 0 ? 0 : v > 255 ? 255 : v;
};

function horizontalPass(src, width, height, channels, outWidth) {
  const coeffs = coefficients(width, outWidth);
  const out = new Uint8ClampedArray(outWidth * height * channels);
  for (let y = 0; y < height; y++) {
    for (let xx = 0; xx < outWidth; xx++) {
      const { xmin, kk } = coeffs[xx];
      for (let c = 0; c < channels; c++) {
        let ss = HALF;
        for (let x = 0; x < kk.length; x++) ss += src[(y * width + x + xmin) * channels + c] * kk[x];
        out[(y * outWidth + xx) * channels + c] = clip8(ss);
      }
    }
  }
  return out;
}

function verticalPass(src, width, height, channels, outHeight) {
  const coeffs = coefficients(height, outHeight);
  const out = new Uint8ClampedArray(width * outHeight * channels);
  for (let yy = 0; yy < outHeight; yy++) {
    const { xmin: ymin, kk } = coeffs[yy];
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < channels; c++) {
        let ss = HALF;
        for (let y = 0; y < kk.length; y++) ss += src[((y + ymin) * width + x) * channels + c] * kk[y];
        out[(yy * width + x) * channels + c] = clip8(ss);
      }
    }
  }
  return out;
}

// data: interleaved 8-bit pixels, channels per pixel. Returns a Uint8ClampedArray of the same
// layout at outWidth x outHeight. Pillow runs the vertical pass first when the height shrinks by
// more than twice what the width does; the order changes the 8-bit intermediate, so it matters.
export function resizeBicubic(data, width, height, channels, outWidth, outHeight) {
  const horizontalFirst = !(height - outHeight > 0 && height - outHeight > (width - outWidth) * 2);
  let out = data;
  if (horizontalFirst) {
    if (outWidth !== width) out = horizontalPass(out, width, height, channels, outWidth);
    if (outHeight !== height) out = verticalPass(out, outWidth, height, channels, outHeight);
  } else {
    if (outHeight !== height) out = verticalPass(out, width, height, channels, outHeight);
    if (outWidth !== width) out = horizontalPass(out, width, outHeight, channels, outWidth);
  }
  return out === data ? new Uint8ClampedArray(data) : out;
}

// The size GLM-OCR's processor resizes to (smart_resize in transformers.js, with the
// processor's patch_size 14, merge_size 2, temporal_patch_size 2 and its size limits from
// preprocessor_config.json). Resizing straight to it makes the processor's own resize, which is
// a canvas in the browser, a no-op.
export function processorSize(width, height, { factor = 28, minPixels = 12544, maxPixels = 9633792, temporal = 2 } = {}) {
  if (height < factor || width < factor) {
    const scale = Math.max(factor / height, factor / width);
    height = Math.round(height * scale);
    width = Math.round(width * scale);
  }
  let h = Math.round(height / factor) * factor;
  let w = Math.round(width / factor) * factor;
  if (temporal * h * w > maxPixels) {
    const beta = Math.sqrt((temporal * height * width) / maxPixels);
    h = Math.max(factor, Math.floor(height / beta / factor) * factor);
    w = Math.max(factor, Math.floor(width / beta / factor) * factor);
  } else if (temporal * h * w < minPixels) {
    const beta = Math.sqrt(minPixels / (temporal * height * width));
    h = Math.ceil((height * beta) / factor) * factor;
    w = Math.ceil((width * beta) / factor) * factor;
  }
  return [w, h];
}

// The shipped cap (MAX_PIXELS and capPixels in src/webgpu.js), as sizes only.
export const SHIPPED_MAX_PIXELS = 576 * 864;
export function cappedSize(width, height, maxPixels = SHIPPED_MAX_PIXELS) {
  const scale = Math.sqrt(maxPixels / (width * height));
  return scale >= 1 ? [width, height] : [Math.round(width * scale), Math.round(height * scale)];
}
