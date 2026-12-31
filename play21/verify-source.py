#!/usr/bin/env python3
"""Verify the full pinned Play21 corresponding-source snapshot; no writes/network."""
import hashlib, re
from pathlib import Path, PurePosixPath
ROOT = Path(__file__).resolve().parent
PINS = ROOT / 'SOURCE-PINS.sha256'
EXTRA = {'SOURCE-PINS.sha256', 'verify-source.py', 'SOURCE-CANDIDATE.md'}
# Build/test outputs are outside all pinned compiler-input and test-source paths.
IGNORED_DIRS = {'out', 'node_modules'}
EXPECTED = {}
def require(v, msg):
    if not v:
        raise SystemExit(msg)
for line in PINS.read_text(encoding='utf-8').splitlines():
    m = re.fullmatch(r'([a-f0-9]{64})  (.+)', line)
    require(m, 'Invalid pin line')
    sha, name = m.groups()
    p = PurePosixPath(name)
    require(not p.is_absolute() and '..' not in p.parts and p.as_posix() == name and '\\' not in name and name not in EXPECTED, 'Invalid/duplicate path')
    EXPECTED[name] = sha
require(len(EXPECTED) == 88, 'Unexpected pin count')
actual = set()
def walk(directory):
    for p in directory.iterdir():
        relative = p.relative_to(ROOT).as_posix()
        if directory == ROOT and p.name in IGNORED_DIRS:
            require(p.is_dir() and not p.is_symlink(), 'Unsafe generated directory: ' + relative)
            continue
        require(not p.is_symlink(), 'Unexpected symlink: ' + relative)
        if p.is_dir():
            walk(p)
        else:
            require(p.is_file(), 'Unexpected file type: ' + relative)
            if relative not in EXTRA:
                actual.add(relative)
walk(ROOT)
require(actual == set(EXPECTED), 'Source inventory mismatch: missing=' + repr(sorted(set(EXPECTED)-actual)) + ' extra=' + repr(sorted(actual-set(EXPECTED))))
for name, sha in EXPECTED.items():
    require(hashlib.sha256((ROOT/name).read_bytes()).hexdigest() == sha, 'Hash mismatch: ' + name)
print('Play21 exact source snapshot 88/88 verified')
