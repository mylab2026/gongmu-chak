"""챗봇 지식자료 chatbot/TREE-REFERENCE.md를 templates.json에서 만든다(손으로 고치지 않는다).
사용: python tools/tree_reference.py            → 파일 갱신
      python tools/tree_reference.py --check    → 최신이 아니면 실패"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / 'chatbot' / 'TREE-REFERENCE.md'
TITLES = {'planning': '기획부터', 'design': '설계부터', 'construction': '공사부터',
          'annual-construction-direct': '연간단가 공사 · 직접 계약 관리', 'annual-construction-workOnly': '연간단가 공사 · 작업지시 관리만',
          'annual-service-direct': '연간단가 용역 · 직접 계약 관리', 'annual-service-workOnly': '연간단가 용역 · 작업지시 관리만'}


def version():
    return re.search(r"'version': '([0-9.]+)", (ROOT / 'app.py').read_text(encoding='utf-8')).group(1)


def lines(nodes, depth=0):
    for node in nodes:
        yield '  ' * depth + '- ' + node['label']
        yield from lines(node.get('children', []), depth + 1)


def render():
    templates = json.loads((ROOT / 'templates.json').read_text(encoding='utf-8'))
    out = [f'# 표준 폴더 참고 — 공무착착 {version()} (templates.json에서 자동 생성)', '',
           '이 자료는 프로그램의 표준 폴더 구조입니다. **실제 사업 폴더는 사용자의 계약 연결·관리 방식·직접 편집으로 달라지므로, 사용자가 첨부한 현재 상태.txt·정리 이력의 실제 경로를 항상 우선합니다.** 번호나 이름을 이 자료만 보고 고쳐 안내하지 마세요.', '',
           '## 모든 유형에 공통인 점', '',
           '- 사업 폴더 맨 위에 접수 폴더 `0 정리할 문서 모음`이 있습니다(구버전 사업은 `00 정리할_원본문서`). 분류하지 못한 보류 자료도 원래 경로째 여기로 모입니다.',
           '- 아래의 계약 가지(`도급공사 1`, `용역1`, `관급자재 1`)는 자리표시입니다. 실제 사업에서는 등록한 계약에 맞춰 `1 도급공사`, `2 재해예방 기술지도`처럼 계약 종류 이름과 번호로 만들어지고, 계약 수만큼 늘거나 계약이 없으면 빠집니다.',
           '- 사업에 기본·설계·공사 안전보건대장이 있으면 대분류 맨 뒤 번호로 `N 안전보건대장`이 추가되고, 그 아래 `1 기본안전보건대장`·`2 설계안전보건대장`·`3 공사안전보건대장`이 생깁니다(표준 목록에는 없음).',
           '- 사용자가 PC에서 직접 만들어 추가한 폴더, 새 폴더 제안으로 만든 폴더는 이 목록에 없습니다.',
           '- 표준 폴더 안의 자료 묶음은 `A 260805 외장재 색상 협의`처럼 A·B·C와 원래 이름으로 들어가고, 차수 자료는 `1 1차 설계변경`처럼 차수 폴더에 들어갑니다.', '']
    for key, nodes in templates.items():
        out += ['## ' + TITLES.get(key, key) + f' (`{key}`)', '', *lines(nodes), '']
    return '\n'.join(out).rstrip() + '\n'


def main():
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding='utf-8')  # Windows 콘솔(cp1252 등)에서 한글 출력이 깨지지 않게
        except (AttributeError, ValueError):
            pass
    text = render()
    if '--check' in sys.argv:
        if not TARGET.is_file() or TARGET.read_text(encoding='utf-8').replace('\r\n', '\n') != text:
            raise SystemExit('chatbot/TREE-REFERENCE.md가 templates.json과 다릅니다. python tools/tree_reference.py 로 갱신하세요.')
        print('TREE-REFERENCE.md 최신')
        return
    TARGET.write_text(text, encoding='utf-8')
    print(TARGET)


if __name__ == '__main__':
    main()
