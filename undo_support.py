"""Test helper: 2026-11-29부터 되돌리기는 파일을 '0 정리할 문서 모음/되돌린 자료_YYMMDD_HHMM/<원래 경로>'에 모은다.
되돌린 결과를 정리 전 경로로 읽어 바이트·이름·하위 경로가 그대로인지 비교할 때 쓴다(합성 자료 검사 전용)."""
import re

BUCKET = re.compile(r'^(0 정리할 문서 모음|00 정리할_원본문서)/되돌린 자료(?:_\d{6}_\d{4})?(?: \(\d+\))?(?:/(.*))?$')


def original(key, before=()):
    m = BUCKET.match(key)
    if not m:
        return key
    rest = m.group(2)
    if rest is None:
        return None  # 되돌린 자료 폴더 자체
    inbox = m.group(1) + '/' + rest
    return inbox if inbox in before and rest not in before else rest


def undone(current, before=()):
    """dict(경로→내용)나 경로 모음을 정리 전 경로로 바꿔 돌려준다."""
    if isinstance(current, dict):
        return {original(k, before): v for k, v in current.items() if original(k, before) is not None}
    mapped = [original(k, before) for k in current]
    mapped = [k for k in mapped if k is not None]
    return type(current)(mapped) if not isinstance(current, (list, tuple)) else sorted(set(mapped)) if isinstance(current, list) else tuple(mapped)


def bucket_of(root, inbox='0 정리할 문서 모음'):
    found = sorted(p for p in (root / inbox).iterdir() if p.is_dir() and p.name.startswith('되돌린 자료')) if (root / inbox).is_dir() else []
    return found[-1] if found else None


def restored(root, relative, inbox='0 정리할 문서 모음'):
    """되돌린 뒤 이 원래 경로의 파일·폴더가 있는 곳(되돌린 자료 폴더 안)."""
    bucket = bucket_of(root, inbox)
    parts = relative.split('/')
    if parts[0] in ('0 정리할 문서 모음', '00 정리할_원본문서'):
        parts = parts[1:]
    return bucket.joinpath(*parts) if bucket else root / relative
