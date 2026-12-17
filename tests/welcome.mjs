import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../installer/app/app.js',import.meta.url),'utf8');
const ctx = vm.createContext({});
vm.runInContext(source.slice(source.indexOf('function startWelcomeGreeting('),source.indexOf('const refreshWelcomeGreeting')),ctx);
const banner={hidden:false};
const headline={};
const toggle={addEventListener(type,fn){this[type]=fn}};
const motion={matches:false,addEventListener(type,fn){this[type]=fn}};
let id=0, time=0, visible=true;
const queue=new Map();
const refresh=ctx.startWelcomeGreeting({
  banner,headline,toggle,motion,visible:()=>visible,now:()=>new Date(2026,11,17,8,0),
  schedule(fn,delay){queue.set(++id,{fn,at:time+delay});return id},cancel(k){queue.delete(k)}
});
function move(ms) {
 const target=time+ms;
 while(queue.size) {
  const [k,item]=[...queue.entries()].sort((a,b)=>a[1].at-b[1].at)[0];
  if(item.at>target)break;
  time=item.at;queue.delete(k);item.fn();
 }
 time=target;
}
const aceh='Saleum aneuk Nanggroe';
assert.equal(headline.textContent,aceh);
assert.equal(headline.lang,'ace');
move(6500);assert.equal(headline.textContent,'S');
move(1000);assert.equal(headline.textContent,'Selamat pagi');
assert.equal(headline.lang,'id');
move(6500);assert.equal(headline.textContent,'Ada yang bisa kubantu?');
move(6500);assert.equal(headline.textContent,aceh);
move(6000);assert.notEqual(headline.textContent,'Butuh solusi komputer?');
toggle.click();assert.match(toggle.textContent,/Lanjutkan/);
const paused=headline.textContent;move(25000);assert.equal(headline.textContent,paused);
toggle.click();assert.equal(headline.textContent,aceh);
motion.matches=true;motion.change();move(30000);assert.equal(headline.textContent,aceh);assert.ok(toggle.hidden);
motion.matches=false;motion.change();banner.hidden=true;refresh();move(20000);assert.equal(queue.size,0);
banner.hidden=false;refresh();visible=false;refresh();move(30000);assert.equal(queue.size,0);
visible=true;refresh();assert.equal(headline.textContent,aceh);
console.log('Welcome: Aceh at startup and returns, daypart greeting, typing, pause/resume, hidden pane, reduced motion all passed.');

