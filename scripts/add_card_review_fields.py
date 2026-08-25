from pathlib import Path
import re

path = Path("/home/ubuntu/shui-shi-gan-hua-wang/shared/cards.ts")
text = path.read_text()
pattern = re.compile(r'(primaryTag: "([^\"]+)")(?= \},)')
text, count = pattern.subn(lambda m: f'{m.group(1)}, rarityNote: "一般玩家較少接觸的跨領域專業概念", tagIntent: ["真實方向", "混淆方向", "混淆方向"]', text)
if count != 20:
    raise SystemExit(f"expected 20 cards, updated {count}")
path.write_text(text)
