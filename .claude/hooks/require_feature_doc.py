"""Stop: no deja cerrar la sesion si hubo cambios en src/ sin documentar.

Exige un docs/features/*.md tocado en la sesion. Usa git status para captar
tambien archivos creados por shell (un PostToolUse de Edit|Write no los ve).
"""
import json
import os
import subprocess
import sys

try:
    datos = json.load(sys.stdin)
except Exception:
    sys.exit(0)

if datos.get("stop_hook_active"):  # evitar bucles
    sys.exit(0)

raiz = os.environ.get("CLAUDE_PROJECT_DIR", ".")
try:
    salida = subprocess.run(["git", "status", "--porcelain", "-uall"], cwd=raiz,
                            capture_output=True, text=True, timeout=15).stdout
except Exception:
    sys.exit(0)

lineas = [l[3:].strip().strip('"') for l in salida.splitlines() if l.strip()]
hay_codigo = any(r.startswith(("src/", "public/", "functions/")) for r in lineas)
hay_doc = any(r.startswith("docs/features/") and r.endswith(".md")
              and not r.endswith("LEEME.md") for r in lineas)

if hay_codigo and not hay_doc:
    print(json.dumps({
        "decision": "block",
        "reason": ("Antes de terminar: documenta lo implementado en "
                   "docs/features/AAAA-MM-DD-<slug>.md usando la plantilla de "
                   "docs/features/LEEME.md (que, por que, archivos, como probar, estado) "
                   "y agrega una linea a docs/CHANGELOG.md."),
    }))
sys.exit(0)
