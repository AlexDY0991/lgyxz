"""Depth maps for films: public/<name>.webp -> public/deep<name>.webp

  pip install onnxruntime pillow numpy
  python tools/depth.py model.onnx land08 hero1 ...

The model is Depth Anything V2 Small (Apache 2.0), exported to ONNX:
https://huggingface.co/onnx-community/depth-anything-v2-small  onnx/model.onnx
It runs on this machine; no picture leaves it."""
import sys
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

public = Path(__file__).resolve().parent.parent / 'public'
net = ort.InferenceSession(sys.argv[1])
for name in sys.argv[2:]:
    im = Image.open(public / f'{name}.webp').convert('RGB')
    k = (518 if im.width < im.height else 616) / min(im.size)
    size = [round(v * k / 14) * 14 for v in im.size]
    a = np.asarray(im.resize(size, Image.LANCZOS), np.float32) / 255
    a = ((a - [.485, .456, .406]) / [.229, .224, .225]).astype(np.float32).transpose(2, 0, 1)[None]
    d = net.run(None, {net.get_inputs()[0].name: a})[0].squeeze()
    lo, hi = np.percentile(d, 1), np.percentile(d, 99)
    out = Image.fromarray((np.clip((d - lo) / (hi - lo), 0, 1) * 255).astype(np.uint8))
    # Grow the near parts a hair and soften: edges stretch instead of tearing.
    out = out.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.6))
    out.convert('RGB').save(public / f'deep{name}.webp', quality=90, method=6)
    print(name, out.size)
