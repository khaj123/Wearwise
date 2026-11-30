"""Build the single-file prototype and refresh the browser extension's shared files (Python 3, no packages).

- Wearwise_Prototype.html: index.html with styles, data, app and images embedded.
- extension/data.js and extension/assets/: copies of data.js and assets/ so the extension
  folder can be loaded on its own with "Load unpacked".
"""
from pathlib import Path
import base64, json, shutil

root = Path(__file__).resolve().parent
read = lambda name: (root / name).read_text(encoding='utf-8')

assets = {f.stem: 'data:image/jpeg;base64,' + base64.b64encode(f.read_bytes()).decode('ascii')
          for f in sorted((root / 'assets').glob('*.jpg'))}
html = read('index.html')
html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>' + read('styles.css') + '</style>')
html = html.replace('<script src="data.js"></script>', '<script>' + read('data.js') + '</script>')
html = html.replace('<script src="app.js"></script>',
                    '<script>window.WEARWISE_ASSETS=' + json.dumps(assets) + ';</script><script>' + read('app.js') + '</script>')
(root / 'Wearwise_Prototype.html').write_text(html, encoding='utf-8')
print('Created Wearwise_Prototype.html')

ext = root / 'extension'
shutil.copyfile(root / 'data.js', ext / 'data.js')
(ext / 'assets').mkdir(exist_ok=True)
for f in (root / 'assets').glob('*.jpg'):
    shutil.copyfile(f, ext / 'assets' / f.name)
print('Updated extension/data.js and extension/assets/')
