#!/usr/bin/env python3
"""js/arena-data.js 의 니케마다 ch = [충전 배수, 한 번에 맞히는 수] 를 붙임(무기 기본값과 다를 때만). js/arena.js 의 burstTime 이 씀.

  python tools/arena/charge.py <global-nikkes.json>

global-nikkes.json = nikke.top 의 니케 표(id, name, weapon, chargeMultiplier, hitsPerCharacter). 1발당 충전량은 이미 있는 g 를 씀
"""
import json, re, sys, os

PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'arena-data.js')
DEF = {'RL': [4, 1], 'SR': [1, 1], 'SG': [10, 10], 'AR': [1, 1], 'SMG': [1, 1], 'MG': [1, 1]}
WP = {1: 'SG', 2: 'RL', 3: 'SR', 4: 'AR', 5: 'SMG', 6: 'MG'}
FIX = {'앵커': '119', '에이드': '142', '코코아': '094', '아야나미 레이 (가칭)': '043', '2B': '042', '루피 : 윈터 쇼퍼': '122', '에이다 웡': '168', '퀸 (니지마 마코토)': '179', '솔져 O.W.': '135', '솔져 F.A.': '136', '솔져 E.G.': '143'}
nm = lambda s: re.sub(r'[^a-z0-9가-힣]', '', re.sub(r'treasure|\(.*?\)', '', (s or '').lower()))

G = json.load(open(sys.argv[1], encoding='utf-8')); byid = {x['id']: x for x in G}; by = {}
for x in G:
    for k in (x['name'].get('ko'), x['name'].get('en')):
        if nm(k): by.setdefault(nm(k) + ('+' if x['id'].endswith('T') else ''), x)
src = open(PATH, encoding='utf-8', newline='').read(); cut = src.index('window.DORO_ARENA_DATA=') + len('window.DORO_ARENA_DATA=')
D = json.loads(src[cut:].rstrip().rstrip(';')); miss = []; k = 0
for n in D['nikke']['nikkes']:
    n.pop('ch', None); t = '+' if n.get('tr') else ''
    x = byid.get(FIX.get(n['ko'])) or by.get(nm(n['ko']) + t) or by.get(nm(n['en']) + t) or (t and (by.get(nm(n['ko'])) or by.get(nm(n['en'])))) or None
    if not x or WP[x['weapon']] != n['w']: miss.append(n['ko']); continue
    c = [x.get('chargeMultiplier') or 1, x.get('hitsPerCharacter') or 1]
    if c != DEF[n['w']]: n['ch'] = c; k += 1
print('붙임', k, '기본값 사용', len(miss), miss)
open(PATH, 'w', encoding='utf-8', newline='').write(src[:cut] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\r\n')
