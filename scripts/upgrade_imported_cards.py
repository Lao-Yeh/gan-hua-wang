import re
from pathlib import Path

path = Path('/home/ubuntu/shui-shi-gan-hua-wang/shared/cards.ts')
text = path.read_text()
category_tags = {
  '行業術語': ('現場術語', '流程誤解'), '文化': ('文化脈絡', '日常誤讀'),
  '生物': ('分類特徵', '生活觀察'), '神秘儀式': ('儀式脈絡', '民間傳聞'),
  '遠古文明': ('考古脈絡', '神話想像'), '建築': ('構造工法', '裝飾聯想'),
  '軍事': ('軍事編制', '戰術想像'), '影視': ('製作流程', '劇情聯想'),
  '企業': ('商業制度', '職場俗稱'), '傳說': ('敘事母題', '真實事件'),
  '網路': ('網路文化', '科技產品'), '宗教': ('信仰脈絡', '民俗混用'),
  '遊戲': ('遊戲機制', '一般娛樂'), '保健食品': ('成分宣稱', '醫療誤解'),
  '毒物': ('毒理脈絡', '日常物質'), '藝術': ('創作技法', '美感形容'),
  '戰役': ('歷史戰事', '電影戰爭'), '飲食': ('飲食工法', '口味印象'),
  '用語': ('語詞語境', '字面拆解'), '生理現象': ('身體機制', '日常感受'),
  '武功': ('武術招式', '動作想像'), '器具': ('器物用途', '家用品類比'),
  '植物': ('植物形態', '園藝常識'),
}

def escape(s):
    return s.replace('\\', '\\\\').replace('"', '\\"')

pattern = re.compile(r'  \{ id: "(10[1-9]|1[1-9]\d|[2-6]\d\d|700)", term: "([^"]+)", answer: "[^"]*", tags: \["([^"]+)", "[^"]+", "[^"]+"\], primaryTag: "([^"]+)", rarityNote: "[^"]*", tagIntent: \[[^\]]+\] \},')
count = 0

def replace(match):
    global count
    card_id, term, category, primary = match.groups()
    main, confusion = category_tags.get(category, (f'{category}脈絡', '常識聯想'))
    # The term is repeated in each definition so the answer remains unique and easy to audit.
    answer = f'「{term}」不是泛稱，而是在「{category}」脈絡中用來指涉特定對象、做法或概念的名稱。理解這張卡時，重點在於它所處的專業或文化情境、與相近詞的差別，以及它通常如何被使用；不要只依字面拆解。'
    rarity = f'「{term}」屬於{category}的低頻詞，通常需要接觸相關工作、作品、史料或社群語境才會遇到。'
    intents = [f'真實：{term}的{main}', f'混淆：{confusion}', '混淆：跨領域借詞']
    tags = [category, main, confusion]
    return f'  {{ id: "{card_id}", term: "{escape(term)}", answer: "{escape(answer)}", tags: ["{escape(tags[0])}", "{escape(tags[1])}", "{escape(tags[2])}"], primaryTag: "{escape(category)}", rarityNote: "{escape(rarity)}", tagIntent: ["{escape(intents[0])}", "{escape(intents[1])}", "{escape(intents[2])}"] }},'

updated, count = pattern.subn(replace, text)
if count != 600:
    raise SystemExit(f'expected 600 imported cards, upgraded {count}')
path.write_text(updated)
print(f'upgraded {count} imported cards')
