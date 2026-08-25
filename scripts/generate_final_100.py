import json
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from openai import OpenAI

root = Path('/home/ubuntu/shui-shi-gan-hua-wang')
text = (root / 'shared/cards.ts').read_text()
existing = re.findall(r'term: "([^"]+)"', text)
client = OpenAI()
schema = {'type':'object','properties':{'cards':{'type':'array','items':{'type':'object','properties':{
'id':{'type':'string'},'term':{'type':'string'},'category':{'type':'string'},'answer':{'type':'string'},'tags':{'type':'array','items':{'type':'string'},'minItems':3,'maxItems':3},'tagIntent':{'type':'array','items':{'type':'string'},'minItems':3,'maxItems':3},'rarityNote':{'type':'string'}
},'required':['id','term','category','answer','tags','tagIntent','rarityNote'],'additionalProperties':False}}},'required':['cards'],'additionalProperties':False}
categories = ['民俗儀式','古代文明','建築工藝','軍事史','影視技術','企業管理','傳說神話','網路技術','宗教史','遊戲設計','營養保健','毒物學','藝術史','戰役戰術','飲食文化','語言用語','生理現象','武術流派','傳統器具','植物學']

def generate(batch_index, category_batch):
    start = 701 + batch_index * 10
    end = start + 9
    prompt = f'''請創作 10 張台灣繁體中文「誰是幹話王」冷門知識題卡，使用下列 5 個領域，每個領域產出兩張不同題卡：{category_batch}。每張卡的 category 必須是指定領域之一。詞語必須是真實存在、可查證、一般人不常知道的專業術語、歷史名詞、技法、器具、現象或文化概念，不能和常見泛稱重複；生成後會由程式檢查與既有題庫是否重複。id 必須依序使用 {start} 到 {end}。answer 寫 45 至 100 字的具體定義，說明是什麼及用途、機制、背景或重要性，不可使用泛用模板。tags 是三個具體短語，第一個必須等於 category，另外兩個是容易混淆但實際不同的具體概念。tagIntent 逐一說明，第一項以「真實：」開頭，後兩項以「混淆：」開頭。rarityNote 說明一般人為何少遇到。只輸出 JSON。'''
    r = client.chat.completions.create(model='gpt-5-mini', messages=[{'role':'system','content':'你是嚴謹的百科編輯與題庫策展人。'},{'role':'user','content':prompt}], max_completion_tokens=12000, response_format={'type':'json_schema','json_schema':{'name':'final_10','strict':True,'schema':schema}})
    if not r.choices or not r.choices[0].message.content:
        raise RuntimeError('empty model response')
    return json.loads(r.choices[0].message.content)['cards']

batches = [categories[i:i+5] for i in range(0, 20, 5)] * 2
cards = []
with ThreadPoolExecutor(max_workers=1) as pool:
    futures = [pool.submit(generate, i, batch) for i, batch in enumerate(batches)]
    for f in as_completed(futures):
        result = f.result()
        if len(result) != 10: raise SystemExit('batch returned wrong card count')
        cards.extend(result)
by_id = {c['id']: c for c in cards}
if len(by_id) != 100 or set(by_id) != {str(i) for i in range(701,801)}:
    raise SystemExit('IDs are not exactly 701-800')
terms = [c['term'] for c in cards]
if len(set(terms)) != 100 or set(terms) & set(existing): raise SystemExit('term collision detected')
for c in cards:
    if len(c['answer']) < 40 or len(set(c['tags'])) != 3 or len(c['tagIntent']) != 3 or c['tags'][0] != c['category']:
        raise SystemExit(f'quality gate failed: {c["id"]}')
(root / 'scripts/generated_final_100.json').write_text(json.dumps(by_id, ensure_ascii=False, indent=2))
print('wrote 100 final cards')
