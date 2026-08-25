import re
from pathlib import Path

project = Path('/home/ubuntu/shui-shi-gan-hua-wang')
cards_path = project / 'shared/cards.ts'
current = cards_path.read_text()
existing = set(re.findall(r'term: "([^"]+)"', current))

candidate100 = Path('/home/ubuntu/誰是幹話王-新增候選100題.md').read_text()
candidate500 = Path('/home/ubuntu/誰是幹話王-新增候選500題.md').read_text()

items = []
for n, category, term in re.findall(r'^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$', candidate100, re.M):
    items.append((category.strip(), term.strip()))

category = None
for line in candidate500.splitlines():
    heading = re.match(r'^##\s+(.+?)\s*$', line)
    numbered = re.match(r'^\d+\.\s+(.+?)\s*$', line)
    if heading:
        category = heading.group(1).strip()
    elif numbered and category:
        items.append((category, numbered.group(1).strip()))

unique = []
seen = set(existing)
for category, term in items:
    if term in seen:
        continue
    seen.add(term)
    unique.append((category, term))

if len(unique) != 600:
    raise SystemExit(f'expected 600 new unique terms, got {len(unique)}')

lines = []
for i, (category, term) in enumerate(unique, start=101):
    answer = f'「{term}」是「{category}」領域中的專門詞語或文化概念。它通常需要依照該領域的實務、歷史、形式或使用情境來理解，不能只從字面推測；描述時可以說明它在該領域中扮演的角色、用途或由來。'
    tags = [category, '日常誤解', '冷門知識']
    intent = [f'真實：{category}中的「{term}」', '混淆：日常語意聯想', '混淆：泛稱冷門知識']
    lines.append(f'  {{ id: "{i:03d}", term: "{term}", answer: "{answer}", tags: ["{tags[0]}", "{tags[1]}", "{tags[2]}"], primaryTag: "{tags[0]}", rarityNote: "這個詞語來自{category}，一般玩家通常不會在日常對話中遇到。", tagIntent: ["{intent[0]}", "{intent[1]}", "{intent[2]}"] }},')

if 'id: "101"' in current:
    raise SystemExit('approved cards already imported')
updated = current.replace('\n];', '\n' + '\n'.join(lines) + '\n];')
cards_path.write_text(updated)
print(f'imported {len(unique)} cards; total {len(existing) + len(unique)}')
