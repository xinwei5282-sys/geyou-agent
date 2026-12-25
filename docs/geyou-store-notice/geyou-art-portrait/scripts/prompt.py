"""读取同包技能规则，输出单款指令。无网络请求，不读取用户照片。"""
import argparse
from pathlib import Path
import json
import sys

def build(style):
    skill = (Path(__file__).resolve().parents[1] / 'SKILL.md').read_text(encoding='utf-8')
    rules, presets = skill.split('## 全年龄段适配', 1)[1].split('## 场景', 1)
    rows = [line[2:].split(' | ') for line in presets.split('## 交付')[0].splitlines() if line.startswith('- ')]
    if len(rows) != 4 or len({row[0] for row in rows}) != 4:
        raise ValueError('请检查技能中的四款场景配置')
    for key, title, scene in rows:
        if style in (key, title):
            prompt = '只编辑本次提供的单张原照，输出一张独立照片。\n' + rules.strip() + '\n本次风格为' + title + '。' + scene
            return dict(styleId=key, styleName=title, count=1, prompt=prompt)
    raise ValueError('请选择一个风格：' + '、'.join(row[0] for row in rows))

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('style', help='风格编号或中文名')
    parser.add_argument('--json', action='store_true', help='输出 JSON')
    args = parser.parse_args()
    try:
        data = build(args.style)
    except ValueError as exc:
        parser.error(str(exc))
    sys.stdout.buffer.write(((json.dumps(data, ensure_ascii=False) if args.json else data['prompt'])+'\n').encode('utf-8'))
