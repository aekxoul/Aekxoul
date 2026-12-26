"""Optional, after editing styles or scripts. Run python3 tools/refresh-assets.py."""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSET = re.compile(r'((?:href|src)=")((?:styles|scripts|assets/events)/[\w.-]+\.(?:css|js))(?:\?rev=[\w-]+)?(")')


def update_link(m):
    before, path, after = m.groups()
    revision = hashlib.sha256((ROOT / path).read_bytes()).hexdigest()[:12]
    return f"{before}{path}?rev={revision}{after}"


if __name__ == "__main__":
    target = ROOT / "index.html"
    original = target.read_text(encoding="utf-8")
    refreshed = ASSET.sub(update_link, original)
    if refreshed != original:
        target.write_text(refreshed, encoding="utf-8")
        print("Updated index.html. Publish it with your changed assets.")
    else:
        print("Asset versions already match.")
