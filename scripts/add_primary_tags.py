from pathlib import Path
import re

path = Path("/home/ubuntu/shui-shi-gan-hua-wang/shared/cards.ts")
text = path.read_text()
pattern = re.compile(r'(tags: \["([^\"]+)", "[^\"]+", "[^\"]+"\])(?= \},)')
text, count = pattern.subn(lambda m: f'{m.group(1)}, primaryTag: "{m.group(2)}"', text)
if count != 20:
    raise SystemExit(f"expected 20 cards, updated {count}")
path.write_text(text)
