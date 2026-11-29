from pathlib import Path
import json
p=Path(__file__).resolve().parent
c=json.loads((p/'catalog.json').read_text())
(p/'catalog.js').write_text('window.DEFAULT_CATALOG='+json.dumps(c)+';\n')
