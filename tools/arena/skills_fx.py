#!/usr/bin/env python3
"""버스트 스킬 원문 → 시뮬레이터용 효과(fx)를 뽑아 js/arena-data.js 의 니케마다 붙임.

  python tools/arena/skills_fx.py <skills.json>        # 니케 SSR 스킬 시트를 JSON으로 바꾼 것 (build.py 가 쓰는 파일)

fx = { cd: 재사용 초, acts: [ { to: 'enemy'|'ally'|'self', sel: 'all'|'pick'|'range'|'front'|'random'|'revive',
                               n: 대상 수, by: 'atk'|'def'|'hp'|'lowhp', cls: 1|2|3(해당 클래스만), eff: [ {k, v, s} ] } ] }
k: dmg(%ATK) · dot(%ATK/초, s초) · inv(무적 s초) · taunt · undy(불굴) · stun · atk(공격력 ▲ v%) · dmgup(공격 대미지 ▲ v%)
   · heal(시전자 최대 체력 v%) · shield(시전자 최대 체력 v%) · dr(받는 대미지 ▼ v%) · amp(받는 대미지 ▲ v%) · defdown · revive(v% 체력)
   · hpup(최대 체력 ▲ v%) · selfdps(차지·무기 변경 등 자기 딜 모드, v=배율 대략)
조건이 붙은 줄("~라면", "~일 때")은 1단계에서는 뺌. "동일 적 대상에게"는 앞 줄 대상에 그대로 더함.
"""
import json, re, sys, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PATH = os.path.join(ROOT, 'js', 'arena-data.js')
SKILLS = json.load(open(sys.argv[1], encoding='utf-8'))
SRC = open(PATH, encoding='utf-8').read()
CUT = SRC.index('window.DORO_ARENA_DATA=') + len('window.DORO_ARENA_DATA=')
D = json.loads(SRC[CUT:].rstrip().rstrip(';'))

norm = lambda n: re.sub(r'\s+', '', n.split('\n')[0]).replace('+', '')
by_name = {}
for r in SKILLS:
    by_name.setdefault(norm(r['이름']), []).append(r)

NUM = r'([\d.]+)'


def target(cond):
    c = cond.replace('\n', ' ')
    if '전투불능' in c: return {'to': 'ally', 'sel': 'revive', 'n': 1}
    cls = 1 if '화력형' in c else 2 if '방어형' in c else 3 if '지원형' in c else None
    t = None
    if '적 전체' in c: t = {'to': 'enemy', 'sel': 'all'}
    elif '공격 범위 내 적' in c: t = {'to': 'enemy', 'sel': 'front', 'n': 3}
    elif '적' in c and '아군' not in c:
        m = re.search(r'적\s*(\d+)\s*기', c) or re.search(r'적들', c)
        n = int(m.group(1)) if m and m.groups() and m.group(1) else 3
        by = 'atk' if '공격력이 가장 높은' in c else 'def' if '방어력이 가장 높은' in c else 'hp' if '체력이 가장 높은' in c else None
        sel = 'pick' if by else 'random' if '무작위' in c else 'front'
        t = {'to': 'enemy', 'sel': sel, 'n': n}
        if by: t['by'] = by
    elif '아군 전체' in c: t = {'to': 'ally', 'sel': 'all'}
    elif '아군' in c:
        m = re.search(r'아군\s*(\d+)\s*기', c); n = int(m.group(1)) if m else 1
        by = 'lowhp' if ('낮은' in c and '체력' in c) else 'atk' if '공격력이 가장 높은' in c else None
        t = {'to': 'ally', 'sel': 'pick', 'n': n}
        if by: t['by'] = by
    elif '자신' in c: t = {'to': 'self', 'sel': 'all'}
    if t and cls: t['cls'] = cls
    return t


def effects(text):
    out = []
    for tok in re.findall(r'\[([^\]]+)\]', text.replace('\n', ' ')):
        tok = tok.strip()
        m = re.match(NUM + r'초 유지', tok)
        if m:
            for e in reversed(out):
                if 's' not in e: e['s'] = float(m.group(1)); break
            continue
        v = re.search(NUM + r'\s*%', tok) or re.search(r'최종 공격력\s*' + NUM + r'\s*버스트', tok); v = float(v.group(1)) if v else None
        if '재사용 시간' in tok and '▼' in tok:
            m2 = re.search(NUM + r'\s*초', tok)
            if m2: out.append({'k': 'cdr', 'v': float(m2.group(1))})
            continue
        if '엄폐물' in tok: continue  # 엄폐물 부활·체력은 니케 체력이 아님
        if '부활' in tok and v is not None: out.append({'k': 'revive', 'v': v})
        elif '무적' in tok and '면역' not in tok: out.append({'k': 'inv'})
        elif '도발' in tok: out.append({'k': 'taunt'})
        elif '불굴' in tok: out.append({'k': 'undy'})
        elif tok == '기절' or tok.endswith(': 기절'): out.append({'k': 'stun'})
        elif '이로운 효과' in tok and ('해제' in tok or '제거' in tok): out.append({'k': 'dispel', 'v': float((re.search(r'(\d+)\s*개', tok) or [0, 9])[1])})
        elif '해로운 효과' in tok and ('해제' in tok or '제거' in tok): out.append({'k': 'cleanse'})
        elif tok.startswith('은신'): out.append({'k': 'stealth'})
        elif '분배' in tok and '대미지' in tok and '%' not in tok: out.append({'k': 'share'})
        elif v is None: continue
        elif '버스트 게이지 충전' in tok: out.append({'k': 'gauge', 'v': v})
        elif '크리티컬 확률' in tok and '▲' in tok: out.append({'k': 'crit', 'v': v})
        elif '크리티컬 대미지' in tok and '▲' in tok: out.append({'k': 'critdmg', 'v': v})
        elif '지속 대미지' in tok and '▲' not in tok: out.append({'k': 'dot', 'v': v})
        elif re.search(r'대미지$', tok) and '▲' not in tok and '▼' not in tok: out.append({'k': 'dmg', 'v': v})
        elif '보호막' in tok: out.append({'k': 'shield', 'v': v})
        elif '지속 회복' in tok: out.append({'k': 'hot', 'v': v})
        elif '회복' in tok and ('최대 체력' in tok): out.append({'k': 'heal', 'v': v})
        elif '회복' in tok and '공격 대미지 비례' in tok: out.append({'k': 'lifesteal', 'v': v})
        elif '받는 대미지' in tok and '▼' in tok: out.append({'k': 'dr', 'v': v})
        elif '받는 대미지' in tok and '▲' in tok: out.append({'k': 'amp', 'v': v})
        elif '방어력' in tok and '▼' in tok: out.append({'k': 'defdown', 'v': v})
        elif re.match(r'(시전자 기준 )?공격력 ' + NUM + r'% ▲', tok): out.append({'k': 'atk', 'v': v})
        elif tok.startswith('공격 대미지') and '▲' in tok: out.append({'k': 'dmgup', 'v': v})
        elif '최대 체력' in tok and '▲' in tok: out.append({'k': 'hpup', 'v': v})
        elif ('차지 대미지' in tok or '우월 코드 공격 대미지' in tok) and '▲' in tok: out.append({'k': 'selfdps', 'v': v})
    return out


def clauses(r, treasure):
    """한 행의 (조건, 효과) 쌍들. 칸 안에 '■'로 조건이 여러 개면 빈 줄 기준으로 효과와 짝지음"""
    cond, eff = r['스킬발동조건 및 대상'], r['스킬효과']
    if treasure and r['애장품 스킬효과'].strip(): cond, eff = (r['애장품 스킬발동조건 및 대상'] or cond), r['애장품 스킬효과']
    if '■' not in cond: return [(cond, eff)]
    cs = [c.replace('■', '').strip() for c in re.split(r'\n\s*\n', cond) if c.strip()]
    es = [e.strip() for e in re.split(r'\n\s*\n', eff) if e.strip()]
    if len(cs) != len(es): return [(cs[0] if cs else cond, eff)]
    return list(zip(cs, es))


def fx_for(rows, treasure):
    acts, cd, last = [], None, None
    for r in rows:
        if r['스킬순서'] != '버스트': continue
        m = re.search(r'\((\d+)초\)', r['스킬타입'])
        if m: cd = int(m.group(1))
        for cond, eff in clauses(r, treasure):
            c1 = cond.replace('\n', ' ')
            if '동일 적 대상' in c1:
                if last and last['to'] == 'enemy':
                    for e in effects(eff):
                        if e['k'] == 'dmg': last['eff'].append(e)
                continue
            if re.search(r'라면|일 때|경우', c1): continue
            t = target(c1)
            if '사용 무기 변경' in eff:
                t = t or {'to': 'self', 'sel': 'all'}
                m = re.search(r'최초 대미지\s*:\s*최종 공격력\s*' + NUM, eff)
                e = effects(eff)
                if m: acts.append({'to': 'enemy', 'sel': 'front', 'n': 1, 'eff': [{'k': 'dmg', 'v': float(m.group(1))}]})
                e.append({'k': 'selfdps', 'v': 100.0, 's': 10.0})
                t = dict(t, eff=e); acts.append(t); last = t; continue
            if not t: continue
            e = effects(eff)
            if not e: continue
            t = dict(t, eff=e); acts.append(t); last = t
    return {'cd': cd or 40, 'acts': acts} if acts or cd else None


TRIG = [  # (정규식, 종류) — 위에서부터 먼저 맞는 것
    (r'첫 풀 ?버스트 타임 시작 시', 'fb1'), (r'풀 ?버스트 타임 (시작 )?시(?! ?지속)', 'fb'), (r'풀 ?버스트 타임 종료 시', 'fbend'),
    (r'풀 ?버스트 타임 (지속 시|동안|일 때 한하여)', 'fbon'), (r'전투 시작 시|적 등장 시', 'start'),
    (r'버스트 (\d)단계 진입 시', 'stage'), (r'버스트 스킬 사용 시', 'cast'),
    (r'(일반 공격|펠릿) (\d+)회 (명중|공격) ?시', 'hits'), (r'풀 ?차지 (공격 )?(\d+)회 (명중|공격) ?시', 'fcn'), (r'풀 ?차지 공격 (명중 )?시', 'fc'),
    (r'마지막 탄환 (명중|발사|공격) 시', 'last'), (r'(\d+)회 피격 ?시', 'hitn'), (r'피격 시 (\d+)% 확률로', 'hitp'),
    (r'자신의 체력이 (\d+)% 이하(일 때|라면)', 'lowhp'), (r'적 처치 시', 'kill'), (r'(\d+)초 ?마다', 'every'), (r'일반 공격 (명중 )?시', 'hits1'),
]
SKIP = ['파츠', '루트 탐색', '괴도', '기억 흡수', '차지 중', '유지 시', '회복 효과 적용', '상태라면', '상태일 때', '중첩 상태', '코어', '타겟이 출현', '엄폐물']


def trig_of(c):
    if any(k in c for k in SKIP): return None
    for rx, kind in TRIG:
        m = re.search(rx, c)
        if not m: continue
        t = {'on': kind}
        nums = [g for g in m.groups() if g and g.isdigit()] if m.groups() else []
        if kind in ('stage',): t['n'] = int(nums[0])
        if kind in ('hits', 'fcn', 'hitn', 'every'): t['n'] = int(nums[0])
        if kind == 'hitp': t['p'] = int(nums[0]) / 100
        if kind == 'lowhp': t['hp'] = int(nums[0]) / 100
        if kind == 'hits' and '펠릿' in c: t['pellet'] = 1
        if kind == 'hits1': t = {'on': 'hits', 'n': 1}
        return t
    return None


def pas_for(rows, treasure):
    out = []
    for r in rows:
        if r['스킬순서'] == '버스트' or ('패시브' not in r['스킬타입'] and '액티브' not in r['스킬타입']): continue
        for cond, eff in clauses(r, treasure):
            c1 = cond.replace('\n', ' ')
            if '아니라면' in c1 or ('라면' in c1 and not re.search(r'체력이 \d+% 이(하|상)이?라면|동일 스쿼드', c1)): continue
            m = re.search(r'액티브\((\d+)초\)', r['스킬타입'])
            tr = {'on': 'every', 'n': int(m.group(1)), 'first': 1} if m else trig_of(c1)
            if not tr and re.search(r'체력이 \d+% 이상', c1): tr = {'on': 'start'}  # 체력 높을 때 상시 버프 → 시작부터 지속으로 근사
            if not tr: continue
            if '동일 스쿼드' in c1: tr['squad'] = r['소속']
            e = effects(eff)
            if not e: continue
            harm = any(x['k'] in ('dmg', 'dot', 'stun', 'amp', 'defdown', 'dispel') for x in e)
            if '대상에게' in c1 and '아군' not in c1: tg = {'to': 'enemy', 'sel': 'hit'}
            else: tg = target(re.split(r'(?:라면|있다면|한하여)\s*', c1)[-1]) or ({'to': 'enemy', 'sel': 'hit'} if harm else {'to': 'self', 'sel': 'all'})
            if '아군 공용' in eff: tg = {'to': 'ally', 'sel': 'all'}
            if tg['to'] != 'enemy' and harm: e = [x for x in e if x['k'] not in ('dmg', 'dot', 'stun', 'amp', 'defdown', 'dispel')]
            if not e: continue
            a = dict(tg, eff=e, tr=tr)
            lim = re.search(r'전투 중 (\d+)회 발동', eff)
            if lim: a['lim'] = int(lim.group(1))
            out.append(a)
    return out


MANUAL = {  # 스킬 원문이 없는 신규 니케: 조사 결과(lootandwaifus 등) 요약을 수동으로
    '아니스:스타': {'cd': 20, 'acts': [{'to': 'ally', 'sel': 'all', 'eff': [{'k': 'dmgup', 'v': 34, 's': 10}]}]},
    '홍련:신살': {'cd': 40, 'acts': [{'to': 'enemy', 'sel': 'front', 'n': 1, 'eff': [{'k': 'dmg', 'v': 3000}]}, {'to': 'self', 'sel': 'all', 'eff': [{'k': 'atk', 'v': 120, 's': 10}]}]},
    '라플라스:얼티밋히어로': {'cd': 40, 'acts': [{'to': 'enemy', 'sel': 'all', 'eff': [{'k': 'dmg', 'v': 2954}]}, {'to': 'self', 'sel': 'all', 'eff': [{'k': 'atk', 'v': 63, 's': 10}]}]},
    '드레이크:그레이트빌런': {'cd': 40, 'acts': [{'to': 'enemy', 'sel': 'all', 'eff': [{'k': 'dmg', 'v': 1350}]}]},
    '브래디:산타슈톨렌': {'cd': 20, 'acts': [{'to': 'enemy', 'sel': 'all', 'eff': [{'k': 'dmg', 'v': 1100}]}]},
    '마리안:퀸': {'cd': 40, 'acts': [{'to': 'enemy', 'sel': 'all', 'eff': [{'k': 'dmg', 'v': 1346}, {'k': 'amp', 'v': 5, 's': 60}]}, {'to': 'self', 'sel': 'all', 'eff': [{'k': 'atk', 'v': 78, 's': 10}]}]},
    '라푼젤:생츄어리': {'cd': 20, 'acts': [{'to': 'ally', 'sel': 'all', 'eff': [{'k': 'atk', 'v': 20, 's': 10}]}]},
    '맥스웰:오디너리미케닉': {'cd': 20, 'acts': [{'to': 'ally', 'sel': 'all', 'eff': [{'k': 'dmgup', 'v': 25, 's': 10}]}]},
    '아크레인저블랙': {'cd': 40, 'acts': [{'to': 'enemy', 'sel': 'pick', 'by': 'hp', 'n': 1, 'eff': [{'k': 'dot', 'v': 267, 's': 10}]}]},
}
MANUAL_PAS = {  # 원문 없는 신규 니케 패시브(조사 결과 요약 기준, 대략)
    '레이블': [{'to': 'self', 'sel': 'all', 'eff': [{'k': 'shield', 'v': 30.15, 's': 999}], 'tr': {'on': 'start'}},
             {'to': 'self', 'sel': 'all', 'eff': [{'k': 'shield', 'v': 30.15, 's': 999}], 'tr': {'on': 'hits', 'n': 1, 'noshield': 1}, 'lim': 2},
             {'to': 'ally', 'sel': 'all', 'eff': [{'k': 'dr', 'v': 70.4, 's': 5}], 'tr': {'on': 'start'}, 'lim': 1}],
    '아니스:스타': [{'to': 'ally', 'sel': 'all', 'eff': [{'k': 'gaugeup', 'v': 6}], 'tr': {'on': 'start'}},
                  {'to': 'ally', 'sel': 'all', 'eff': [{'k': 'dmgup', 'v': 34, 's': 10}], 'tr': {'on': 'fb'}}],
    '홍련:신살': [{'to': 'enemy', 'sel': 'hit', 'eff': [{'k': 'dmg', 'v': 40}], 'tr': {'on': 'hits', 'n': 1}}],
    '맥스웰:오디너리미케닉': [{'to': 'ally', 'sel': 'all', 'eff': [{'k': 'gauge', 'v': 7.15}], 'tr': {'on': 'fc'}}],
    '레이블': [{'to': 'self', 'sel': 'all', 'eff': [{'k': 'shield', 'v': 30.15, 's': 999}], 'tr': {'on': 'start'}},
             {'to': 'self', 'sel': 'all', 'eff': [{'k': 'shield', 'v': 30.15, 's': 999}], 'tr': {'on': 'hits', 'n': 1, 'noshield': 1}, 'lim': 2},
             {'to': 'ally', 'sel': 'all', 'eff': [{'k': 'dr', 'v': 70.4, 's': 5}], 'tr': {'on': 'start'}, 'lim': 1}],
    '마리안:퀸': [{'to': 'enemy', 'sel': 'random', 'n': 1, 'eff': [{'k': 'dmg', 'v': 60}, {'k': 'amp', 'v': 5.05, 's': 60}], 'tr': {'on': 'every', 'n': 4}}],
}
n_fx = n_none = n_pas = 0
for n in D['nikke']['nikkes']:
    key = norm(n['ko'])
    fx = MANUAL.get(key) or fx_for(by_name.get(key, []), bool(n.get('tr')))
    if fx: n['fx'] = fx; n_fx += 1
    else: n.pop('fx', None); n_none += 1
    sq = {r['소속'] for r in by_name.get(key, []) if r.get('소속')}
    if sq: n['sq'] = sorted(sq)[0]
    pas = MANUAL_PAS.get(key) if key in MANUAL_PAS else pas_for(by_name.get(key, []), bool(n.get('tr')))
    if pas: n['pas'] = pas; n_pas += 1
    else: n.pop('pas', None)
open(PATH, 'w', encoding='utf-8', newline='\n').write(SRC[:CUT] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('fx', n_fx, 'none', n_none, 'pas', n_pas)
