"""PostToolUse(Edit|Write): registra cada archivo tocado en .claude/session-changes.jsonl."""
import datetime
import json
import os
import sys
from pathlib import Path

try:
    datos = json.load(sys.stdin)
except Exception:
    sys.exit(0)

ruta = (datos.get("tool_input") or {}).get("file_path")
if ruta:
    log = Path(os.environ.get("CLAUDE_PROJECT_DIR", ".")) / ".claude" / "session-changes.jsonl"
    linea = json.dumps({"ts": datetime.datetime.now().isoformat(timespec="seconds"),
                        "archivo": ruta}, ensure_ascii=False)
    with open(log, "a", encoding="utf-8") as f:
        f.write(linea + "\n")
sys.exit(0)
