import re
from collections import Counter
from pathlib import Path

root = Path('/home/ubuntu/shui-shi-gan-hua-wang')
text = (root / 'shared/cards.ts').read_text()
rows = []
for line in text.splitlines():
    match = re.search(r'id: "(10[1-9]|1[1-9]\d|200)", term: "([^"]+)".*?primaryTag: "([^"]+)"', line)
    if match:
        rows.append((int(match.group(1)), match.group(2), match.group(3)))
rows.sort()
ids = [x[0] for x in rows]
if len(rows) != 100 or ids != list(range(101, 201)):
    missing = sorted(set(range(101, 201)) - set(ids))
    extra = sorted(set(ids) - set(range(101, 201)))
    raise SystemExit(f'expected ids 101-200, got {len(rows)}; first={ids[:5]}; last={ids[-5:]}; missing={missing}; extra={extra}')
counts = Counter(category for _, _, category in rows)
lines = ['# 「誰是幹話王」新增候選題目 100 題（已合併版本）', '', '> 本檔由目前共享題庫的 101–200 題回溯建立，保存已確認候選詞與其主分類，供去重與分類覆蓋檢查使用。', '', '| 編號 | 分類 | 詞語 |', '|---:|---|---|']
lines.extend(f'| {n - 100} | {category} | {term} |' for n, term, category in rows)
lines.extend(['', '## 分類統計', ''])
lines.extend(f'- {category}：{count} 題' for category, count in sorted(counts.items()))
out = root / 'candidate_100.md'
out.write_text('\n'.join(lines) + '\n')
print(f'wrote {out}; categories={len(counts)}; counts={dict(counts)}')
