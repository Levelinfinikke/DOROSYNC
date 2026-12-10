import re, json, html, sys
s = open(sys.argv[1], encoding='utf-8').read()
deck = json.load(open(sys.argv[2], encoding='utf-8'))
s = re.sub(r'<img[^>]*?alt="([^"]*)"[^>]*>', lambda m: '[IMG:' + m.group(1) + ']', s)
s = re.sub(r'<svg.*?</svg>', '', s, flags=re.S)
ko2id = {}
for n in deck['nikkes']:
    ko = n['name'].get('ko') or n['name'].get('en')
    ko2id[ko] = n['id']
    ko2id[n['name'].get('en')] = ko2id.get(n['name'].get('en'), n['id'])
def to_id(name):
    name = html.unescape(name).strip()
    if name.endswith('(애장품)'):
        name = name.replace('(애장품)', '').strip() + ' +'
    if name in ko2id: return ko2id[name]
    alt = name.replace(' : ', ':')
    for k, v in ko2id.items():
        if k and k.replace(' ', '') == name.replace(' ', ''): return v
    return None
unknown = set()
def faces(seg):
    names = re.findall(r'\[IMG:([^\]]*)\]', seg)
    ids = []
    for nm in names:
        i = to_id(nm)
        if not i: unknown.add(nm)
        ids.append(i)
    return ids, [html.unescape(x) for x in names]
teams = {}; res = {}
cards = re.split(r'<section class="am-card" data-am-card="', s)[1:]
for c in cards:
    key = c[:c.index('"')]
    name = html.unescape(re.search(r'<h3 class="am-card-name">(.*?)</h3>', c).group(1))
    rate = re.search(r'채용률 ([\d.]+)%', c)
    for row in re.findall(r'<div class="am-vs (am-vs-[a-z]+)">(.*?)(?=<div class="am-vs |<div class="am-counter|</section>|<div class="am-rows-head)', c, flags=re.S):
        cls, body = row
        me = re.search(r'<span class="am-vs-me">(.*?)</span>', body, re.S).group(1)
        foe = re.search(r'<span class="am-vs-foe-f">(.*?)</span>', body, re.S).group(1)
        fname = html.unescape(re.search(r'<b class="am-foe-name">(.*?)</b>', body).group(1))
        tk = html.unescape(re.search(r'data-am-try="([^"]*)"', body).group(1))
        a, b = tk.split('>')
        mi, mn = faces(me); fi, fn = faces(foe)
        teams.setdefault(a, {'ids': mi, 'names': mn})
        teams.setdefault(b, {'ids': fi, 'names': fn, 'label': fname})
        det = re.search(r'<span class="am-det">(.*)', body, re.S)
        tip = None; score = None
        if det:
            d = det.group(1)
            sc = re.search(r'(\d+)/40 → (\d+)/40', d)
            if sc: score = [int(sc.group(1)), int(sc.group(2))]
            txt = re.sub(r'<[^>]+>', ' ', d)
            txt = html.unescape(re.sub(r'\s+', ' ', txt)).strip()
            tip = txt[:220]
        res[tk] = {'r': cls.replace('am-vs-', ''), 'score': score, 'tip': tip}
    teams.setdefault(key, {})
    teams[key]['label'] = name
    if rate: teams[key]['pick'] = float(rate.group(1))
upd = re.search(r'최종 업데이트:\s*</span>\s*<[^>]*>([^<]*)<', s) or re.search(r'최종 업데이트:[^0-9]*([0-9]{4}년 [0-9]+월 [0-9]+일)', s)
out = {'source': 'https://nikke-synergy.com/arena-matchups_ko', 'updated': upd.group(1) if upd else '', 'teams': teams, 'results': res}
json.dump(out, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(teams), 'teams', len(res), 'results; unknown names:', unknown, 'updated', out['updated'])
from collections import Counter
print(Counter(v['r'] for v in res.values()))
for k, t in teams.items(): print(k, t.get('label'), t.get('pick'), t.get('names'))
