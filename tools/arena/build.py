# Builds nikke_data.js for the PvP counter tool from:
#  - nikke-deck.com assets/data.json (burst generation per RL window, hits, PvP rank)
#  - Nikke SSR skill sheet (Korean skill text) -> automatic PvP trait tags
import json, re, sys, os

BASE = os.path.join(os.path.dirname(__file__), '..', 'data')
deck = json.load(open(os.path.join(BASE, 'nikkedeck.json'), encoding='utf-8'))
skills = json.load(open(os.path.join(BASE, 'skills.json'), encoding='utf-8'))
manual_path = os.path.join(os.path.dirname(__file__), 'manual_tags.json')
manual = json.load(open(manual_path, encoding='utf-8')) if os.path.exists(manual_path) else {}

def norm(n):
    return re.sub(r'\s+', '', n.split('\n')[0]).replace('+', '')

by_name = {}
for r in skills:
    by_name.setdefault(norm(r['이름']), []).append(r)

def pct_sum(text, kind):
    """sum of 'N% <kind>' occurrences"""
    return sum(float(x) for x in re.findall(r'([\d.]+)%\s*' + kind, text))

def tag_rows(rows, treasure):
    tags = {}
    notes = []
    def add(t, v=1):
        tags[t] = max(tags.get(t, 0), v)
    for r in rows:
        cond = r['스킬발동조건 및 대상']
        eff = r['스킬효과']
        if treasure and r['애장품 스킬효과'].strip():
            cond = r['애장품 스킬발동조건 및 대상'] or cond
            eff = r['애장품 스킬효과']
        cond1 = cond.replace('\n', ' ')
        eff1 = eff.replace('\n', ' ')
        txt = cond1 + ' ' + eff1
        is_burst = r['스킬순서'] == '버스트'
        enemy_all = '적 전체' in cond1 or bool(re.search(r'적 전체에게\s*\[[^\]]*대미지', eff1))
        enemy = '적' in cond1 and '아군' not in cond1.split('적')[0][-4:] if '적' in cond1 else False
        ally = '아군' in cond1 or '자신' in cond1
        if '무적' in eff1 and '면역' not in eff1.split('무적')[0][-3:]:
            add('INVULN', 2 if is_burst else 1)
        if '도발' in eff1:
            add('TAUNT', 2 if is_burst else 1)
        if '[기절]' in eff1 or '기절]' in eff1:
            if '적' in cond1:
                add('STUN', 2 if (is_burst and enemy_all) else 1)
        if re.search(r'이로운 효과 (해제|제거)|버프 (해제|제거)', eff1):
            add('DISPEL', 2 if is_burst else 1)
        if re.search(r'해로운 효과 (해제|제거)|디버프 (해제|제거)', eff1):
            add('CLEANSE', 1)
        if '보호막' in eff1:
            add('SHIELD', 2 if is_burst else 1)
        if '부활' in eff1:
            add('REVIVE', 2 if '체력' in eff1 and '엄폐물' not in eff1 else 1)
        if '불굴' in eff1:
            add('UNDYING', 2 if is_burst else 1)
        if re.search(r'받는 대미지\s*[\d.]+%\s*▼', eff1) and ('아군' in cond1):
            v = max(float(x) for x in re.findall(r'받는 대미지\s*([\d.]+)%\s*▼', eff1))
            add('DMG_REDUCE', 2 if v >= 25 else 1)
        if '분배' in eff1 and '대미지' in eff1:
            add('DMG_SHARE', 1)
        if re.search(r'받는 대미지\s*[\d.]+%\s*▲', eff1) and '적' in cond1:
            v = max(float(x) for x in re.findall(r'받는 대미지\s*([\d.]+)%\s*▲', eff1))
            add('AMP', 2 if v >= 20 else 1)
        if '버스트 게이지 충전' in eff1:
            add('GAUGE', 1)
        if '재사용 시간' in eff1 and '▼' in eff1 and '아군' in cond1:
            add('CDR', 1)
        if '은신' in eff1:
            add('STEALTH', 1)
        if ('회복' in eff1) and ('아군' in cond1) and not re.search(r'엄폐물 체력', eff1):
            add('HEAL', 2 if is_burst else 1)
        if is_burst and re.search(r'공격력\s*[\d.]+%\s*▲', eff1) and '아군' in cond1:
            v = max(float(x) for x in re.findall(r'공격력\s*([\d.]+)%\s*▲', eff1))
            if v >= 30:
                add('BUFF_ATK', 1)
        if '피격 시' in cond1 and re.search(r'대미지\]', eff1) and '적' in cond1:
            add('COUNTER', 1)
        if is_burst and re.search(r"버스트 스킬 대미지\s*[\d.]+%\s*▲", eff1) and '아군' in cond1:
            add('NUKE_BUFF', 1)
        if is_burst and ('자신에게' in cond1) and (re.search(r'차지 대미지\s*[\d.]+%\s*▲', eff1) or '최초 대미지' in eff1 or '우월 코드 공격 대미지' in eff1 or '사용 무기 변경' in eff1):
            if '도발' not in eff1:
                add('BURST_DPS', 1)
        if is_burst:
            dmg = pct_sum(eff1, r'(?:방어력 무시 )?(?:버스트 스킬 )?(?:추가 )?대미지')
            if dmg > 0 and ('적' in cond1 or enemy_all):
                m = re.search(r'적\s*(\d)기', cond1)
                if enemy_all or '적들' in cond1 or '범위' in cond1:
                    add('NUKE_AOE', round(dmg))
                elif m:
                    add('NUKE_PICK', round(dmg))
    return tags

WEAPON = {1: 'SG', 2: 'RL', 3: 'SR', 4: 'AR', 5: 'SMG', 6: 'MG'}
out = []
missing = []
for n in deck['nikkes']:
    ko = n['name'].get('ko') or n['name'].get('en')
    treasure = bool(n.get('treasure'))
    key = norm(ko)
    rows = by_name.get(key, [])
    rows = [r for r in rows if r['스킬효과'].strip()]
    tags = tag_rows(rows, treasure) if rows else {}
    if key in manual:
        m = manual[key]
        for t, v in m.get('tags', {}).items():
            tags[t] = v
        if m.get('remove'):
            for t in m['remove']:
                tags.pop(t, None)
    has_skill = bool(rows) or key in manual
    if not has_skill and n['rarity'] == 1:
        missing.append(ko)
    gen = n.get('burstGeneration') or []
    specials = n.get('specials') or []
    default_sp = next((s for s in specials if s.get('default')), None)
    if not gen and default_sp:
        gen = default_sp['burstGeneration']
    cs = next((s for s in specials if s.get('name') == '17%'), None)
    rec = {
        'id': n['id'], 'ko': ko, 'en': n['name'].get('en', ko),
        'r': n['rarity'], 'c': n['class'], 'w': WEAPON[n['weapon']], 'm': n['manufacturer'],
        'b': n['burst'], 'e': n['element'], 'rank': n.get('rank', 'N/A'),
        'g': gen, 'h1': n.get('hitOneTarget') or [0]*5, 'h2': n.get('hitTwoTargets') or [0]*5,
        't': tags, 'sk': 1 if has_skill else 0,
    }
    if cs and cs['burstGeneration'] != gen:
        rec['g17'] = cs['burstGeneration']
        if cs.get('hitOneTarget'):
            rec['h1_17'] = cs['hitOneTarget']
            rec['h2_17'] = cs.get('hitTwoTargets', rec['h2'])
    if n.get('link'):
        rec['link'] = 1
    if n.get('treasure'):
        rec['tr'] = 1
    if n.get('searchTerms'):
        rec['s'] = n['searchTerms']
    out.append(rec)

payload = {'updated': deck['lastUpdated'], 'nikkes': out}
dst = sys.argv[1]
with open(dst, 'w', encoding='utf-8') as f:
    f.write('// Generated from nikke-deck.com data (' + deck['lastUpdated'] + ') + Nikke SSR skill sheet. Do not edit by hand.\n')
    f.write('window.NIKKE_DATA = ')
    json.dump(payload, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print('written', len(out), 'nikkes; ssr without skill text:', missing)
