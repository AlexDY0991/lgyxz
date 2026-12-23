"""Title letters as outlines: writes title.json (contours in em units)."""
import json,sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
f=TTFont(sys.argv[1]);gs=f.getGlyphSet();cm=f.getBestCmap();em=f['head'].unitsPerEm;out={}
for c in sys.argv[2]:
    p=DecomposingRecordingPen(gs);g=gs[cm[ord(c)]];g.draw(p);out[c]={'w':g.width/em,'p':[[o,[[round(x/em,4),round(y/em,4)] for x,y in a if True]] for o,a in p.value]}
json.dump(out,open(sys.argv[3],'w'),ensure_ascii=False)
