// Rebuild the single browser script without a package manager or external dependencies.
const fs = require('node:fs');
const path = require('node:path');
const {Script} = require('node:vm');
const order = require('./src/order.json');
const target = path.join(__dirname, 'assets/app.js');
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const names = fs.readdirSync(path.join(__dirname, 'src')).filter(f => f.endsWith('.js'));
if (new Set(order).size !== order.length || names.length !== order.length ||
    !order.every(name => names.includes(name + '.js'))) throw Error('Check src/order.json');
const parts = order.map(name => {
  const file = 'src/' + name + '.js';
  const code = read(path.join(__dirname,file));
  new Script("(async()=>{'use strict';\n" + code + '\n})()', {filename:file});
  return '// --- ' + file + ' ---\n' + code;
});
const output = ["(async()=>{'use strict';", ...parts, "})().catch(err=>{console.error(err);document.body.innerHTML=`<main style=\"max-width:900px;margin:80px auto;padding:24px;font-family:sans-serif\"><h1>起動に失敗しました</h1><p>${String(err?.message||err)}</p><p>この版は外部JSONを読み込むため、file:// ではなくHTTPサーバー経由で開いてください。</p></main>`});"].join('\n') + '\n';
new Script(output, {filename:target});
if (process.argv.includes('--check')) {
  if (read(target) !== output) throw Error('Run node build.cjs');
} else {
  fs.writeFileSync(target,output);
}
console.log('OK:',order.length,'sources');
