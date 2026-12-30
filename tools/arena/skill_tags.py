#!/usr/bin/env python3
"""스킬 원문 → 니케마다 '왜 쓰는지' 태그(tg)를 뽑아 js/arena-data.js 에 붙임. 화면은 js/arena.js 의 TAGS.

  python tools/arena/skill_tags.py <official.txt> <skills.json> [--show]

official.txt = 블라블라링크 니케 도감의 스킬 글(스킬 레벨 10). '@@<리소스 번호>|이름|3' 줄 뒤에 원문. 애장품 없는 니케의 기준
skills.json  = 니케 SSR 스킬 시트(skills_fx.py 와 같은 파일). 애장품 니케의 기준(도감에는 애장품 스킬이 안 나옴)
tg = [[태그, 설명, …], …]  태그 순서 = ORDER(아레나에서 중요한 순서)
"""
import json, re, sys, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PATH = os.path.join(ROOT, 'js', 'arena-data.js')
ORDER = ['inv', 'undy', 'rev', 'taunt', 'decoy', 'hide', 'slash', 'snipe', 'stun', 'purge', 'hp', 'share', 'dr', 'shield', 'heal', 'noheal', 'gauge', 'clean']  # 아레나는 버스트 한 번에 끝나므로 쿨타임 감소·단순 딜 증가는 넣지 않음
GAUGE = 30    # 풀차지 3번(3RL) 동안 혼자 채우는 버스트 게이지(%)가 이만큼 넘으면 '충전'
# 일섬 = 버스트 한 방으로 적 전체를 크게 깎는 니케. 스킬에 적힌 %가 아니라 버스트를 쏘는 순간 자신에게 걸린 공격력·대미지 증가까지 곱한 값(약 1800% 이상)이거나 방어 무시.
# 프리바티(1408%인데 자기 버프 없음)·언카인드 메이드·하란·솔린·아인·킬로는 빼고, 나유타는 사용자가 일섬으로 확인
SLASH = {'홍련', '라플라스 : 얼티밋 히어로', '마리안 : 퀸', '리버렐리오', '신 : 스위프트 바니', '드레이크', '드레이크 +', '드레이크 : 그레이트 빌런', '베스티 : 택티컬 업', '아야나미 레이 (가칭)', '브래디 : 산타 슈톨렌', '나유타'}
NOSNIPE = {'메이든 : 아이스 로즈'}  # 적힌 %는 높지만 방어형이라 실제 대미지가 낮음
SNIPE = 900   # 버스트로 적 1~2기에게 이만큼 넘게 주면 '저격'

norm = lambda n: re.sub(r'\s+', '', n.split('\n')[0]).replace('+', '')
num = lambda s: float(re.sub(r',', '', s))
fmt = lambda v: ('%.1f' % v).rstrip('0').rstrip('.') if v < 100 else '%d' % round(v)
EFF = re.compile(r'\[((?:[^\[\]]|\[[^\[\]]*\])*)\]')


def clauses_official(txt):
    """[(버스트인지, 조건, [효과 줄…])]. 스킬 이름 줄로 나뉘고, 세 번째가 버스트"""
    out, cond, effs, sk = [], None, [], 0
    lines = [l.strip() for l in txt.split('\n') if l.strip()]
    def flush():
        nonlocal cond, effs
        if cond is not None: out.append([sk, cond, effs])
        cond, effs = None, []
    prev = ''
    for i, l in enumerate(lines):
        if l in ('리플레이스', '닫기') or l.startswith('승리의 여신'): break
        nxt = next((x for x in lines[i + 1:i + 3] if not re.fullmatch(r'[\d.]+ s', x)), '')
        if re.fullmatch(r'[\d.]+ s', l):  # 재사용 시간은 버스트에만 붙음: 바로 앞 줄이 버스트 이름
            if effs and '[' not in effs[-1]: effs.pop()
            flush(); sk = 3; continue
        if l.startswith('■'): flush(); cond = l[1:].strip(); continue
        if nxt.startswith('■') and '[' not in l and not re.search(r'[:%]|에게|상태|\d초', l) and (cond is None or effs):
            flush(); sk = min(3, sk + 1); continue  # 스킬 이름
        if cond is None: continue
        effs.append(l)
    flush()
    return out


def clauses_sheet(rows):
    out = []
    for r in rows:
        k = {'스킬1': 1, '스킬2': 2, '버스트': 3}.get(r['스킬순서'], 1); tr = r['애장품 스킬효과'].strip()
        c = (r['애장품 스킬발동조건 및 대상'] if tr else '') or r['스킬발동조건 및 대상']; e = tr or r['스킬효과']
        cs = [re.sub(r'^■\s*', '', x.strip()).replace('\n', ' ') for x in re.split(r'\n\s*\n|(?=■)', c) if x.strip()]
        es = [x.strip() for x in re.split(r'\n\s*\n', e) if x.strip()]
        if len(cs) != len(es): cs, es = [cs[-1] if cs else ''], [e]
        out += [[k, a, b.split('\n')] for a, b in zip(cs, es)]
    return out


def target(c):
    """조건 글에서 대상만 짧게. (편, 글) 편 = ally/enemy/self/''"""
    c = re.sub(r'\([^)]*\)', '', c)
    seg = re.split(r'(?:라면|있다면|없다면|한하여|했다면|이하라면|이상이라면|때마다| 시와?| 마다|때)\s+', c)[-1]
    # '자신과 자신보다 … 낮은 아군 전체' 처럼 뒤에 붙은 대상이 진짜 대상
    m = re.search(r'(적|아군)\s*(전체|들|무작위\s*\d*\s*기|\d+\s*기)', seg)
    kind = ''
    k = re.search(r'(화력형|방어형|지원형|작열 코드|풍압 코드|철갑 코드|전격 코드|수냉 코드|샷건 소지|스나이퍼 라이플 소지|기관 단총|소총)', seg)
    if m:
        side = 'enemy' if m.group(1) == '적' else 'ally'
        n = re.search(r'(\d+)\s*기', m.group(2)); w = '전체' if m.group(2) in ('전체', '들') else ('%s기' % n.group(1) if n else '1기')
        if '체력' in seg and '낮은' in seg: kind = '체력 낮은 '
        elif '방어력' in seg and '높은' in seg: kind = '방어력 높은 '
        elif '공격력' in seg and '높은' in seg: kind = '공격력 높은 '
        elif '체력' in seg and '높은' in seg: kind = '체력 높은 '
        if k and side == 'ally' or (k and '코드' not in k.group(1)): kind += k.group(1).replace(' 소지', '').replace('스나이퍼 라이플', '저격총') + ' '
        if '전투불능' in seg or '전투 불능' in seg: kind = '쓰러진 ' + kind
        if '무작위' in seg: kind += '무작위 '
        if '범위' in seg: return side, '범위 안 적'
        if side == 'enemy' and n and int(n.group(1)) >= 5: return side, '여러 적'
        if side == 'enemy' and w == '전체': return side, '무작위 적' if '무작위' in seg else '적 전체'
        return side, (kind + m.group(1) + ' ' + w).strip()
    if '무작위 적들' in seg: return 'enemy', '무작위 적'
    if re.search(r'무작위적?\s*\d기', seg): return 'enemy', '무작위 적 ' + re.search(r'(\d)기', seg).group(1) + '기'
    if '적기' in seg.replace(' ', ''): return 'enemy', '체력 낮은 적 1기'
    if '지정한 적' in seg: return 'enemy', '지정한 적'
    if re.search(r'자신(에게|의|과)?', seg): return 'self', '자신'
    if '동일 적' in c or ('대상에게' in seg and re.search(r'명중|피격|타겟', c)): return 'enemy', '맞은 적'
    if '대상에게' in seg: k = re.search(r'(화력|방어|지원)형 아군', c); return 'ally', k.group(0) if k else '대상'
    return '', ''


def plain(c):
    """발동 조건이 하나도 없는 글 = 버스트 스킬(패시브에는 늘 조건이 있음)"""
    return not re.search(r'시 |시$|시와|때|마다|라면|있다면|한하여|상태', re.sub(r'\s+', ' ', c))


def when(sk, c):
    """언제 켜지는지 짧게"""
    if sk == 3: return '버스트'
    c = re.sub(r'\s+', ' ', c)
    if plain(c): return '버스트'
    for a, b in ((r'전투 ?불능 시', '아군이 쓰러지면'), (r'탄의 총합이 (\d+)발', r'아군이 \1발 쓸 때마다'), (r'적 등장 시', '전투 시작'), (r'릴렉스 최대 중첩', '중첩이 다 차면'), (r'회복 효과 적용 시', '회복받을 때'), (r'전투 시작 시와 버스트 스킬 사용 시|전투 시작 시와 풀 버스트', '전투 시작·버스트마다'), (r'버스트 스킬 사용 시', '버스트 사용 때'), (r'전투 시작 시', '전투 시작'), (r'체력이 (\d+)% 이하', r'체력 \1% 이하'), (r'풀 ?버스트 타임 (?:시작|진입) 시', '풀버스트 시작'), (r'풀 ?버스트 타임 종료 시', '풀버스트 끝'), (r'버스트 (\d)단계 진입 시', r'버스트 \1단계'),
                 (r'(\d+)초 ?마다', r'\1초마다'), (r'풀 ?차지 공격 (\d+)회', r'풀차지 \1번'), (r'풀 ?차지 상태를', '풀차지 유지'), (r'풀 ?차지', '풀차지'), (r'마지막 탄환', '마지막 탄'), (r'일반 공격 (?:크리티컬 )?(\d+)회', r'\1발마다'), (r'피격 시 (\d+)% 확률', r'맞을 때 \1%'), (r'(\d+)회 피격', r'\1번 맞으면'), (r'피격 시', '맞을 때'), (r'일반 공격 (?:명중 )?시', '공격 때'), (r'자신이 (?!생존)(\S+) 상태일 때', r'\1 상태일 때')):
        m = re.search(a, c)
        if m: return m.expand(b)
    return ''


def dur(line):
    o = []
    m = re.search(r'\[(\d+(?:\.\d+)?)\s*초 유지\]', line) or re.search(r'\[(\d+)\s*발 유지\]', line)
    if m: o.append(fmt(round(float(m.group(1)), 1) if '.' in m.group(1) and float(m.group(1)) < 10 else float(m.group(1)) // 1) + ('발' if '발 유지' in m.group(0) else '초'))
    m = re.search(r'전투 중 (\d+)회 발동', line)
    if m: o.append('(전투 중 %s번)' % m.group(1))
    return ' '.join(o)


def tags(cl):
    T = {}
    def add(k, txt, v=0):
        L = T.setdefault(k, []); txt = re.sub(r'\s+', ' ', txt).strip()
        if txt not in [x[1] for x in L]: L.append((v, txt))
    last = None
    for sk, cond, effs in cl:
        side, tg = target(cond)
        if '동일 적 대상' in cond and last: side, tg = 'enemy', last
        elif side == 'enemy': last = tg
        w = when(sk, cond)
        burst = sk == 3 or plain(cond)
        if re.search('타겟이? ?(이 )?(출현|등장)', cond): continue  # 보스전에서만 켜짐
        end = '종료 시' in cond and not re.search('전투 시작|버스트 스킬 사용', cond) and '버스트 타임' in cond  # 풀버스트가 끝난 뒤 = 아레나에서는 늦음
        for line in effs:
            if re.match(r'[2-9]회 ?:', line): continue
            s, t, body = side, tg, line
            m = re.match(r'(?:효과|상태|추가 효과)?\s*\d*\s*:?\s*(.*?에게)\s*(\[.*)', line)
            if m and '[' not in m.group(1): s2, t2 = target(m.group(1)); s, t = (s2 or s), (t2 or t); body = m.group(2)
            if '사용 시' in line and '전투 불능' in line: s, t = target(line)
            D = dur(line); pre = (w + ': ' if w else '') + (t + ' ' if t else '')
            for e in EFF.findall(body):
                e = re.sub(r'\s+', ' ', e).strip(); p = re.search(r'([\d.,]+)\s*%', e); P = num(p.group(1)) if p else 0
                if re.fullmatch(r'[\d.]+ ?(초|발) 유지|지속|해제 불가|\d+ ?중첩|전투 중 \d+회 발동|1초 간격', e): continue
                up, dn = '▲' in e or '증가' in e, '▼' in e
                if '무적' in e and '보호막 무적' not in e and '면역' not in e: add('inv', pre + '무적 ' + D)
                elif '불굴' in e: add('undy', pre + '불굴 ' + D)
                elif '엄폐물' in e: continue
                elif '부활' in e and '유지' not in e and P: add('rev', pre + '체력 %s%%로 부활 ' % fmt(P) + D)
                elif '도발' in e: add('taunt', (w + ': ' if w else '') + ('적 전체 도발 ' if '전체' in e or s == 'self' else (t or '맞은 적') + ' 도발 ') + D)
                elif '디코이' in e and '분신' in e: add('decoy', (w + ': ' if w else '') + '최대 체력 %s%% 디코이 ' % fmt(P) + D)
                elif '공격 대상에서 제외' in e: add('hide', (w + ': ' if w else '') + '한 명만 노리는 공격에서 빠짐 ' + D)
                elif '기절' in e and '면역' not in e and s == 'enemy': add('stun', pre + '기절 ' + D)
                elif '이로운 효과' in e and '해제' in e: n = re.search(r'(\d+)\s*개', e); add('purge', pre + '버프 %s개 해제 ' % (n.group(1) if n else '') + D)
                elif '해로운 효과' in e and ('해제' in e or '면역' in e) and s != 'enemy': add('clean', pre + ('디버프 해제 ' if '해제' in e else '디버프 막기 ') + D)
                elif '받는 대미지' in e and '분배' in e and s == 'enemy': continue
                elif '받는 대미지' in e and '분배' in e: add('share', pre + '받는 대미지 나누기 ' + D)
                elif '체력 회복' in e and '분배' in e: continue
                elif '받는 대미지' in e and dn and s != 'enemy' and P >= 8: add('dr', pre + ('' if '코드 적' not in e else re.search(r'(\S+ 코드) 적', e).group(1) + ' ') + '받는 대미지 %s%% 감소 ' % fmt(P) + D, P)
                elif '회복량' in e and dn and s == 'enemy': add('noheal', pre + '받는 회복 %s%% 감소 ' % fmt(P) + D)
                elif '회복량' in e: continue
                elif '보호막' in e and P and '가하는' not in e and '회복' not in e and '다음' not in e and s != 'enemy': add('shield', pre + '최대 체력 %s%% 보호막 ' % fmt(P) + D, P)
                elif '최대 체력' in e and up and P >= (15 if s == 'self' else 10) and s != 'enemy' and '공격력' not in e and '보호막' not in e and not end: add('hp', pre + '최대 체력 %s%% 증가 ' % fmt(P) + D, P)
                elif '회복' in e and P and not end and s in ('ally', '') and 'MP' not in e:
                    if P < (10 if '대미지 비례' in e else 4) and '1초 간격' not in line: continue
                    each = ' ×' + re.search(r'\[(\d+)초 유지\]', line).group(1) + '번' if '1초 간격' in line and re.search(r'\[(\d+)초 유지\]', line) else ''
                    add('heal', pre + ('준 대미지의 %s%% 회복 ' % fmt(P) if '대미지 비례' in e else '최대 체력 %s%% 회복' % fmt(P)) + (each or ' ' + D), P)
                elif '버스트 게이지 충전' in e and P and s != 'enemy' and not end: add('gauge', pre + '버스트 게이지 %s%% %s ' % (fmt(P), '빨리 충전' if '속도' in e else '충전') + D)
                elif burst and s == 'enemy' and '대미지' in e and P and not re.search('받는|지속 대미지', e) and '고정' not in e:
                    P = num(re.findall(r'([\d.,]+)\s*%', e)[-1]); x = re.search(r'(\d+)회 (?:순차|연속)', line); X = (' ×%s' % x.group(1)) if x else ''; add('_hit', json.dumps([t, P, '분배' in e, '무시' in e, X, int(x.group(1)) if x else 1], ensure_ascii=False))
    H = [json.loads(x[1]) for x in T.pop('_hit', [])]
    many = lambda h: h[0] in ('적 전체', '범위 안 적', '무작위 적', '여러 적')
    allh = [h for h in H if many(h) and not h[2]]
    if allh:
        top = max(allh, key=lambda h: h[1] * h[5]); wide = top[0] in ('적 전체', '범위 안 적') or top[0] == '여러 적' and top[5] == 1
        if wide: add('slash', '버스트: %s에게 %s%% %s대미지%s' % (top[0], fmt(top[1]), '방어 무시 ' if top[3] else '', top[4]))
    one = [h for h in H if not many(h)]
    if one:
        top = max(one, key=lambda h: h[1] * h[5]); tx = '버스트: %s에게 %s%% %s대미지%s' % (top[0], fmt(top[1]), '방어 무시 ' if top[3] else '', top[4])
        if top[1] >= SNIPE and not (top[0].startswith('무작위') and top[5] > 1): add('snipe', tx)
    out = []
    for k in ORDER:
        if k not in T: continue
        L = T[k]
        if k in ('dr', 'heal', 'hp', 'shield'): L = sorted(L, key=lambda z: (not z[1].startswith('버스트'), -z[0]))
        if k == 'share' and len(L) > 1: L = [z for z in L if '자신' not in z[1]] or L
        out.append([k] + [x[1] for x in L[:2]])
    return out


def main():
    off, cur = {}, None
    for l in open(sys.argv[1], encoding='utf-8').read().split('\n'):
        m = re.match(r'@@(\d+)\|([^|]*)', l)
        if m: cur = off['c%03d' % int(m.group(1))] = []; continue
        if cur is not None: cur.append(l)
    sheet = {}
    for r in json.load(open(sys.argv[2], encoding='utf-8')): sheet.setdefault(norm(r['이름']), []).append(r)
    src = open(PATH, encoding='utf-8', newline='').read(); cut = src.index('window.DORO_ARENA_DATA=') + len('window.DORO_ARENA_DATA=')
    body = src[cut:].rstrip(); D = json.loads(body.rstrip(';')); miss = []
    for n in D['nikke']['nikkes']:
        n.pop('tg', None); base = n['id'].replace('treasure', ''); key = norm(n['ko'])
        if n.get('tr') and any(r['애장품 스킬효과'].strip() for r in sheet.get(key, [])): cl, s = clauses_sheet(sheet[key]), '시트'
        elif off.get(base): cl, s = clauses_official('\n'.join(off[base])), '공식'
        elif key in sheet: cl, s = clauses_sheet(sheet[key]), '시트'
        else: miss.append(n['ko']); continue
        if s == '공식' and not tags(cl) and key in sheet: cl, s = clauses_sheet(sheet[key]), '시트'
        t = tags(cl + (EXTRA.get(base, []) if n.get('tr') else [])); G = n.get('g') or [0] * 5; g = G[2]  # G = [2RL, 2.5RL, 3RL, 3.5RL, 4RL] 충전량. 태그는 3RL로 정하고 글은 2RL 충전량으로 적음
        if g >= GAUGE:
            old = next((x for x in t if x[0] == 'gauge'), None); tx = '2RL 동안 혼자 %s%% 충전' % fmt(G[0])
            if old: old.insert(1, tx)
            else: t.append(['gauge', tx])
        for k, tx in MORE.get(n['ko'], []):
            old = next((x for x in t if x[0] == k), None)
            if old: old[1:] = (old[1:] + [tx])[:3]
            else: t.append([k, tx])
        t = [x for x in t if not (x[0] == 'slash' and n['ko'] not in SLASH or x[0] == 'snipe' and n['ko'] in NOSNIPE)]
        if base == 'c018': t = [[x.replace('(전투 중 5번)', '(20초에 한 번)') for x in y] for y in t]  # 네온 : 비전 아이: 무적 뒤 20초 동안 다시 안 걸려 실제로는 한 번
        for a, b in FIX.get(base, []): t = [[x.replace(a, b) for x in y] for y in t]
        t.sort(key=lambda x: ORDER.index(x[0]))
        if t: n['tg'] = t
        else: miss.append(n['ko'] + '(태그 없음)')
        if '--show' in sys.argv: print('%s [%s] %s' % (n['ko'], s, ' / '.join(x[0] + '=' + ' ; '.join(x[1:]) for x in t)))
    print('붙임', sum('tg' in n for n in D['nikke']['nikkes']), '빠짐', miss, file=sys.stderr)
    if '--dry' not in sys.argv: open(PATH, 'w', encoding='utf-8', newline='').write(src[:cut] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\r\n')


# 시트에 없는 애장품 스킬 중 아레나 태그가 바뀌는 것(lootandwaifus.com): 플로라
EXTRA = {'c411': [[1, '버스트 2단계 진입 시 아군 전체에게', ['[최대 체력 15.01% ▲] [2초 유지]']]]}

# 조건이 빠지는 스킬(원문 확인 2026-12-30): 라푼젤의 기절은 자신 체력 30% 이하일 때만, 라푼젤 : 생츄어리의 부활은 아군 3명 이상이 쓰러졌을 때, 트리나의 시작 효과는 전격 '소총' 아군만
FIX = {
    'c221': [('버스트: 적 전체 기절 1초', '버스트: 자신 체력 30% 이하일 때 적 전체 기절 1초')],
    'c473': [('버스트: 자신 체력 96%로 부활', '버스트: 아군 3명 이상이 쓰러졌을 때 쓰러진 아군 전원 체력 96%로 부활')],
    'c412': [('전투 시작: 전격 코드 아군', '전투 시작: 전격 코드 소총 아군')],
}

# 글에서 뽑을 수 없는 것. 게이지 수치는 nikke.top 의 계산 규칙
MORE = {
    '베이 +': [['decoy', '버스트 사용 때: 아군이 받는 대미지를 베이의 엄폐물이 나눠 맞음']],
    '베이': [['decoy', '버스트 사용 때: 아군이 받는 대미지를 베이의 엄폐물이 나눠 맞음']],
    '자칼': [['gauge', '연결된 3명이 10번 맞을 때마다 게이지 3.6% 충전']],
    '홍련': [['gauge', '맞을 때마다 게이지 조금씩 충전']],
}

if __name__ == '__main__': main()
