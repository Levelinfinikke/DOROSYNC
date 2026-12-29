"""작게 보이는 초상화용 그림: portraits/코드.webp(256x512) → portraits/64 · 96 · s(144) 폴더에 가로 64 · 96 · 144px 로 줄여 둠.
브라우저가 큰 그림을 한 번에 줄이면 가는 선이 끊겨 보여서, 화면 크기에 맞는 것을 골라 쓰게 함(js/app.js 의 doroPt).
새 니케 그림을 넣은 뒤 `python tools/arena/thumbs.py` 를 한 번 실행. 이미 있고 원본보다 새것이면 건너뜀."""
import glob, os
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'portraits')
SIZES = {'64': 64, '96': 96, 's': 144}
for d, w in SIZES.items():
    os.makedirs(os.path.join(ROOT, d), exist_ok=True); n = b = 0
    for p in glob.glob(os.path.join(ROOT, '*.webp')):
        o = os.path.join(ROOT, d, os.path.basename(p))
        if not (os.path.exists(o) and os.path.getmtime(o) >= os.path.getmtime(p)):
            im = Image.open(p); im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            if w < 144:  # 작은 그림은 살짝 또렷하게(투명도는 그대로)
                a = im.getchannel('A') if im.mode == 'RGBA' else None; im = im.convert('RGB').filter(ImageFilter.UnsharpMask(0.7, 45, 2)) if a is None else Image.merge('RGBA', (*im.convert('RGB').filter(ImageFilter.UnsharpMask(0.7, 45, 2)).split(), a))
            im.save(o, 'WEBP', quality=86 if w < 144 else 78, method=6); n += 1
        b += os.path.getsize(o)
    print(d, '만듦', n, '전체', b // 1024, 'KB')
