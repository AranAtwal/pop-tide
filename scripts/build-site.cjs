// Run from the project root. Only publish the browser build and its dependencies.
const fs = require('node:fs')
const path = require('node:path')
const game = 'output/night-shift'
const dest = process.argv[2] || '_site'
fs.mkdirSync(dest)

function copy(file) {
  const target = path.join(dest, file)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.copyFileSync(file, target)
}

const html = fs.readFileSync(game + '/index.html', 'utf8')
for (const [, src] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  copy(path.posix.normalize(game + '/' + src))
}
for (const font of ['lilita-one', 'nunito']) copy('assets/' + font + '-LICENSE.txt')
for (const [, font] of fs.readFileSync('style.css', 'utf8').matchAll(/url\((assets\/[^)]+)\)/g)) {
  copy(font)
}

// Match file:// play. A static site has no private-room WebSocket server.
fs.writeFileSync(path.join(dest, game, 'index.html'),
  html.replace('</title>', '</title>\n  <style>#room { display: none }</style>'))
fs.writeFileSync(path.join(dest, 'index.html'),
  '<!doctype html><meta charset="utf-8"><title>Pop Tide</title>' +
  '<meta http-equiv="refresh" content="0;url=./output/night-shift/">' +
  '<a href="./output/night-shift/">Play Pop Tide</a>')
