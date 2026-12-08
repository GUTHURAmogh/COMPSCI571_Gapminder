import json
from pathlib import Path
root = Path(__file__).resolve().parent
data = json.loads((root / "data/gapminder.json").read_text(encoding="utf-8"))
(root / "data.js").write_text("const TEACHER_DATA = " + json.dumps(data, ensure_ascii=True, separators=(",", ":"), allow_nan=False) + ";\n", encoding="utf-8")
