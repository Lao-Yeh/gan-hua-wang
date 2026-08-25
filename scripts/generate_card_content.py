import json
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from openai import OpenAI

ROOT = Path('/home/ubuntu/shui-shi-gan-hua-wang')
CARDS = ROOT / 'shared/cards.ts'
OUT = ROOT / 'scripts/generated_card_content.json'
text = CARDS.read_text()
items = re.findall(r'  \{ id: "(10[1-9]|1[1-9]\d|[2-6]\d\d|700)", term: "([^"]+)", .*?primaryTag: "([^"]+)"', text)
if len(items) != 600:
    raise SystemExit(f'expected 600 imported cards, got {len(items)}')

client = OpenAI()

schema = {
  'type': 'object', 'properties': {'cards': {'type': 'array', 'items': {'type': 'object', 'properties': {
    'id': {'type': 'string'}, 'answer': {'type': 'string'}, 'tags': {'type': 'array', 'items': {'type': 'string'}, 'minItems': 3, 'maxItems': 3},
    'tagIntent': {'type': 'array', 'items': {'type': 'string'}, 'minItems': 3, 'maxItems': 3}, 'rarityNote': {'type': 'string'}
  }, 'required': ['id','answer','tags','tagIntent','rarityNote'], 'additionalProperties': False}}},
  'required': ['cards'], 'additionalProperties': False
}

def call(batch):
    prompt = {
      'instruction': '請為以下台灣繁體中文派對遊戲題卡逐題撰寫資料。每題 answer 必須是 45 至 110 字的可查證定義，說明它到底是什麼、在該領域如何使用或為何重要；不可使用「這是一個…」的空泛模板，也不可只重述題目。tags 必須是三個具體短語：第一個是正確領域或意義，後兩個是與該詞容易混淆但實際不同的具體概念。tagIntent 必須逐一解釋三個 tags，其中只有第一項以「真實：」開頭，後兩項以「混淆：」開頭。rarityNote 說明為何一般人不常遇到。不要臆造不存在的事；若詞語有多義，選最常見的專業或文化義。只輸出 JSON。',
      'cards': [{'id': i, 'term': term, 'category': cat} for i, term, cat in batch]
    }
    response = client.chat.completions.create(
      model='gpt-5-mini',
      messages=[
        {'role':'system','content':'你是嚴謹的繁體中文百科編輯與桌遊題卡設計師。'},
        {'role':'user','content': json.dumps(prompt, ensure_ascii=False)}
      ],
      max_completion_tokens=12000,
      response_format={'type':'json_schema','json_schema': {'name':'card_content','strict':True,'schema':schema}},
    )
    return json.loads(response.choices[0].message.content)['cards']

batches = [items[i:i+10] for i in range(0, len(items), 10)]
results = []
with ThreadPoolExecutor(max_workers=3) as pool:
    futures = {pool.submit(call, batch): batch for batch in batches}
    for idx, future in enumerate(as_completed(futures), 1):
        result = future.result()
        if len(result) != len(futures[future]):
            raise SystemExit('batch returned wrong card count')
        results.extend(result)
        print(f'completed {idx}/{len(batches)} batches', flush=True)

by_id = {x['id']: x for x in results}
if set(by_id) != {x[0] for x in items}:
    raise SystemExit('generated IDs do not match imported cards')
failures = []
for card in by_id.values():
    if len(card['answer']) < 30 or len(set(card['tags'])) != 3 or len(card['tagIntent']) != 3:
        failures.append(card['id'])
OUT.write_text(json.dumps(by_id, ensure_ascii=False, indent=2))
print(f'wrote {len(by_id)} generated card contents; review failures: {failures}')
