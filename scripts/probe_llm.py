import json
from openai import OpenAI

client = OpenAI()
response = client.chat.completions.create(
    model='gpt-5-mini',
    messages=[
        {'role': 'system', 'content': '你是繁體中文百科編輯。只輸出 JSON。'},
        {'role': 'user', 'content': '請回答：什麼是「蓋然性」？輸出 {"answer":"至少45字的具體定義"}。'},
    ],
    max_completion_tokens=500,
    response_format={'type': 'json_object'},
)
print(response.model_dump_json())
