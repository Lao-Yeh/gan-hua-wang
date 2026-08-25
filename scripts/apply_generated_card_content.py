import json
import re
from pathlib import Path

root = Path('/home/ubuntu/shui-shi-gan-hua-wang')
cards_path = root / 'shared/cards.ts'
generated_path = root / 'scripts/generated_card_content.json'
current = cards_path.read_text()
generated = json.loads(generated_path.read_text())
updated = []
seen = set()
pattern = re.compile(r'^  \{ id: "(\d{3})", term: "([^"]+)", answer: .*?primaryTag: "([^"]+)".*\},$')
for line in current.splitlines():
    match = pattern.match(line)
    if match and match.group(1) in generated:
        card_id, term, primary_tag = match.groups()
        card = generated[card_id]
        tags = card['tags']
        intents = card['tagIntent']
        if tags[0] != primary_tag:
            tags[0] = primary_tag
            intents[0] = '真實：' + primary_tag + '中的具體意義'
        updated.append(
            f'  {{ id: {json.dumps(card_id, ensure_ascii=False)}, term: {json.dumps(term, ensure_ascii=False)}, '
            f'answer: {json.dumps(card["answer"], ensure_ascii=False)}, '
            f'tags: {json.dumps(tags, ensure_ascii=False)}, primaryTag: {json.dumps(primary_tag, ensure_ascii=False)}, '
            f'rarityNote: {json.dumps(card["rarityNote"], ensure_ascii=False)}, '
            f'tagIntent: {json.dumps(intents, ensure_ascii=False)} }},'
        )
        seen.add(card_id)
    else:
        updated.append(line)
if len(seen) != 600:
    missing = sorted(set(generated) - seen)
    raise SystemExit(f'expected to replace 600 cards, replaced {len(seen)}; missing {missing[:10]}')
cards_path.write_text('\n'.join(updated) + '\n')
print(f'updated {len(seen)} generated cards; total lines {len(updated)}')
