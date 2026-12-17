import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const html = await readFile(new URL('../installer/app/index.html',import.meta.url),'utf8');
const source = await readFile(new URL('../installer/app/app.js',import.meta.url),'utf8');
const scripts = source.slice(source.indexOf("let localContext ="), source.indexOf('function submit(event)'));
const elements = new Map();
function get(id) {
 if(!elements.has(id)) elements.set(id, {
  listeners:{}, textContent:'', hidden:false, disabled:false, open:false,
  addEventListener(type,fn){this.listeners[type]=fn},
  showModal(){this.open=true}, close(){this.open=false;this.listeners.close()}
 });
 return elements.get(id);
}
let requested=0, success, fail, config;
const navigator = {geolocation:{getCurrentPosition(s,f,o){requested++;success=s;fail=f;config=o}}};
const window={isSecureContext:true};
const c = vm.createContext({$:get, navigator,window,updateMode(){},setInterval(){return 1},clearInterval(){},
 get fetch(){throw Error('Device info must not call fetch')},
 get localStorage(){throw Error('Device info must not access storage')},
});
vm.runInContext(scripts,c);
const click = id=>get(id).listeners.click();
const result = ()=>get('device-result').textContent;
for(const [prompt,want] of [
 ['jam berapa?','time'],['tanggal berapa hari ini','time'],['zona waktu saya','time'],['Cek lokasi persis saya!','location'],
 ['Di mana aku sekarang?','location'],['Where am I?','location'],['dimana kantor Central Computer',''],
 ['bekukan jam rapat pukul 10',''],['apa itu lokasi file',''],['buatkan surat dengan lokasi saya','']
]) assert.equal(c.deviceKind(prompt),want,prompt);
for(const id of ['device-info','device-time','device-location','device-title','device-explain','device-result','device-locate']) assert.match(html,new RegExp('id="'+id+'"'));
click('device-time'); assert.match(result(), /UTC[+-]\d\d:\d\d/);assert.equal(requested,0);
click('device-location');assert.equal(requested,0);assert.equal(result(),'');
click('device-locate');assert.equal(requested,1);assert.equal(config.maximumAge,0);assert.equal(config.enableHighAccuracy,true);
success({coords:{latitude:5.1814321,longitude:97.1482345,accuracy:13}});
assert.match(result(), /5\.1814, 97\.1482/); assert.match(result(), /13 meter/);
click('device-locate');success({coords:{latitude:5.1814321,longitude:97.1482345,accuracy:1300}});
assert.match(result(), /5\.18, 97\.15/);assert.match(result(), /1\.3 km/);
click('device-locate');success({coords:{latitude:999,longitude:97,accuracy:2}});
assert.match(result(), /belum bisa menentukan/);
for(const [code,match] of [[1,/tidak diizinkan/],[2,/belum bisa menentukan/],[3,/batas waktu/]]){click('device-locate');fail({code});assert.match(result(),match)}
click('device-locate');get('device-info').close();
success({coords:{latitude:5,longitude:97,accuracy:1}});assert.equal(result(),'');
click('device-location');window.isSecureContext=false;click('device-locate');assert.match(result(),/tidak menyediakan akses lokasi/);
const route=source.slice(source.indexOf('function submit(event)'),source.indexOf("$('composer').addEventListener('submit'"));
assert.ok(route.indexOf('openDeviceInfo(kind); return;') < route.indexOf("fetch('/api/chat'"));
for (const [id,value] of Object.entries({'context-city':'Lhokseumawe','work-start':'22:00','work-end':'02:00','rest-start':'01:00','rest-end':'03:00'})) get(id).value=value;
click('device-context');click('context-save');assert.match(result(),/bertumpuk/);
get('rest-start').value='02:00'; click('context-save');assert.match(result(),/aktif/);
assert.equal(c.snapshotContext(new Date(2026,11,17,23,15)).routine,'jam produktif');
assert.equal(c.snapshotContext(new Date(2026,11,17,2,0)).routine,'jam istirahat');
assert.equal(c.snapshotContext(new Date(2026,11,17,3,0)).routine,'di luar jadwal');
assert.equal(c.snapshotContext().city,'Lhokseumawe');
click('context-disable');assert.equal(c.snapshotContext(),null);
console.log('Device time, explicit location consent, accuracy, invalid input, denied/unavailable/timeout, stale callbacks and isolation checks passed.');
