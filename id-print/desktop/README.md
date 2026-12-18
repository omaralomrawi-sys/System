# ID Print Desktop (Electron)
`app/index.html` is generated: run `python3 ../build.py app` and copy `../dist/id-print.html` to `app/index.html`, then `npm install && npx electron .` (or `npm run dist` for the portable exe on Windows).
The shell adds: full file-system access (Desktop, Documents, drives), Windows scanner import (WIA) and blocks all network requests.
