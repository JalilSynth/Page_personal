"""SessionEnd: deja una linea-resumen rapida en BITACORA_SESIONES.md (sin IA, <1.5 s)."""
import datetime
import json
import os
import sys
from pathlib import Path

try:
    datos = json.load(sys.stdin)
except Exception:
    datos = {}

raiz = Path(os.environ.get("CLAUDE_PROJECT_DIR", "."))
log = raiz / ".claude" / "session-changes.jsonl"
n = 0
if log.exists():
    n = sum(1 for _ in open(log, encoding="utf-8"))
    log.unlink(missing_ok=True)  # se reinicia por sesion

bitacora = raiz / "docs" / "BITACORA_SESIONES.md"
bitacora.parent.mkdir(parents=True, exist_ok=True)
ahora = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
linea = f"- {ahora} · sesion cerrada ({n} escrituras registradas)\n"
contenido = bitacora.read_text(encoding="utf-8") if bitacora.exists() else "# Bitacora de sesiones\n"
partes = contenido.split("\n", 1)
bitacora.write_text(partes[0] + "\n" + linea + (partes[1] if len(partes) > 1 else ""),
                    encoding="utf-8", newline="\n")
sys.exit(0)
