#!/usr/bin/env python3
"""Auto-detect CJK fonts on the system for matplotlib. Returns font path or None."""
import subprocess, os, json

CJK_FONT_PRIORITY = [
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/System/Library/Fonts/PingFang.ttc",
    "C:/Windows/Fonts/msyh.ttc",
    "C:/Windows/Fonts/simhei.ttf",
    "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc",
]

def detect_cjk_font():
    """Return path to first available CJK font (prefer .ttf over .ttc), or None."""
    # First pass: prefer .ttf and .otf
    for p in CJK_FONT_PRIORITY:
        if os.path.exists(p) and p.lower().endswith(('.ttf', '.otf')):
            return p
    # Second pass: fallback to .ttc
    for p in CJK_FONT_PRIORITY:
        if os.path.exists(p):
            return p
    # Fallback: fc-list
    try:
        result = subprocess.run(
            ["fc-list", ":lang=zh", "file"],
            capture_output=True, text=True, timeout=5
        )
        if result.stdout.strip():
            # Return first font path
            for line in result.stdout.strip().split('\n'):
                if ':' in line:
                    return line.split(':')[0].strip()
    except Exception:
        pass
    return None

if __name__ == "__main__":
    font = detect_cjk_font()
    if font:
        print(json.dumps({"found": True, "path": font, "name": os.path.basename(font)}))
    else:
        print(json.dumps({"found": False, "path": None}))
