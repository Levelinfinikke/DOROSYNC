"""아레나 작은 카드용 그림: portraits/코드.webp(256x512) → portraits/s/코드.webp(144x288).
새 니케 그림을 넣은 뒤 `python tools/arena/thumbs.py` 를 한 번 실행. 이미 있고 원본보다 새것이면 건너뜀."""
import glob, os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'portraits')
os.makedirs(os.path.join(ROOT, 's'), exist_ok=True)
n = b = 0
for p in glob.glob(os.path.join(ROOT, '*.webp')):
    o = os.path.join(ROOT, 's', os.path.basename(p))
    if not (os.path.exists(o) and os.path.getmtime(o) >= os.path.getmtime(p)):
        im = Image.open(p); im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB'); im.resize((144, round(im.height * 144 / im.width)), Image.LANCZOS).save(o, 'WEBP', quality=78, method=6); n += 1
    b += os.path.getsize(o)
print('만듦', n, '전체', b // 1024, 'KB')
