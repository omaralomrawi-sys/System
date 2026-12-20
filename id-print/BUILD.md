# Build / edit (Windows)
Needs: Node.js 20+, Python 3.10+.
```
cd id-print
npm install
python tools/vendor.py        # copies libs/models into vendor/ (once)
python build.py app           # -> dist/id-print.html  (single offline file)
copy dist\id-print.html desktop\app\index.html
cd desktop
npm install
npx electron .                # run
```
To update an installed copy: pack with `npx @electron/asar pack . app.asar` is NOT needed — use `npx electron-packager . ID-Print --platform=win32 --arch=x64 --out=out --overwrite --ignore="^/dist$"` and copy `out\ID-Print-win32-x64\resources\app.asar` over the installed `resources\app.asar`.
Source: `src/js/*.js` (order in `src/js/order.txt`), `src/css/app.css`, `src/index.html`, data in `src/data/`.
