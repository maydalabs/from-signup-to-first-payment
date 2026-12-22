const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const font=fs.readFileSync(path.join(__dirname,'fonts/dmsans-normal-latin.woff2')).toString('base64');
const css=read('style.css').replace('FONT_DATA',font)+'\n/* Font license\n'+read('fonts/dmsans.txt')+'\n*/';
const html=read('template.html').replace('/* STYLE */',()=>css).replace('/* MODEL */',()=>read('model.js')).replace('/* SCRIPT */',()=>read('app.js'));
if(process.argv.includes('--check')){
 if(html!==read('index.html')) throw Error('Rebuild index.html using node build.cjs');
}else fs.writeFileSync(path.join(__dirname,'index.html'),html);
console.log('Offline index.html ·',Buffer.byteLength(html),'bytes');
