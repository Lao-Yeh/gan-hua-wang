import re
from pathlib import Path
text = Path('/home/ubuntu/shui-shi-gan-hua-wang/shared/cards.ts').read_text()
for line in text.splitlines():
    m = re.search(r'id: "(\d+)", term: "([^"]+)".*?tags: \[(.*?)\]', line)
    if not m: continue
    tags = re.findall(r'"([^"]+)"', m.group(3))
    if len(tags) != len(set(tags)):
        print(m.group(1), m.group(2), tags)
