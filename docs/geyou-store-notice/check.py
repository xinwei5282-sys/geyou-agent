"""离线回归，运行不依赖 Codex 或图片。"""
import json
from pathlib import Path
import subprocess
import sys

script = Path(__file__).resolve().parent / 'geyou-art-portrait' / 'scripts' / 'prompt.py'
def run(*args):
    return subprocess.run([sys.executable, str(script), *args, '--json'], capture_output=True)
styles = dict(courtyard='中式雅韵',garden='花园时光',studio='影棚肖像',canal='江南水乡')
for key, name in styles.items():
    obj = json.loads(run(key).stdout)
    assert obj == json.loads(run(name).stdout)
    assert obj['styleId']==key and obj['styleName']==name and obj['count']==1
    assert [n for n in styles.values() if n in obj['prompt']]==[name]
for args in [(), ('unknown',), ('garden','studio'), ('garden,studio',)]:
    assert run(*args).returncode != 0
print('OK: 4 styles, 4 aliases, 4 rejected inputs')
