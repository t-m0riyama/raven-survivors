"""Measure a seeded battle on the booted iOS simulator. Serve only the test page."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import subprocess,sys,time

page=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html').read_text()
bench="""
let benchSeed=42
Math.random=()=>((benchSeed=Math.imul(benchSeed,1664525)+1013904223>>>0)/4294967296)
save.sound=false
function setup(){
  start();t=280;stage=1;nextElite=300;awake=14;inv=99;L[0]=6;L[2]=4;L[3]=4
  for(let j=0;j<160;j++){
    if(j<5)elite(j+1);else enemy()
    Object.assign(foes[j],point(p,95+j*2,j*2.4),{hp:100000})
    drops.push({...point(p,120+j*3,j*2.2),n:1})
  }
}
let times=[],cpu=[],prev
function measure(now){
  const i=cpu.length
  if(i%90===0)setup()
  let a=performance.now()
  update(1/60);draw()
  cpu.push(performance.now()-a)
  if(i>=30)times.push(now-prev)
  prev=now
  if(times.length<240)return requestAnimationFrame(measure)
  const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
  const result={width:innerWidth,height:innerHeight,canvas:c.width,ua:navigator.userAgent,fps:1000/avg(times),p95:times.sort((a,b)=>a-b)[227],ms:avg(cpu.slice(30)),slow:times.filter(x=>x>34).length}
  document.body.innerText=JSON.stringify(result)
  fetch('/report',{method:'POST',body:JSON.stringify(result)})
}
window.onload=()=>requestAnimationFrame(measure)
"""
if '--pair' in sys.argv:
    bench=bench.replace("if(i%90===0)setup()", "if(i%90===0){id=i/90;save.open.fill(true);save.partners[id]=1-id;setup();evolved=true;awakeKills=49;awakenKill();awake=.7;if(ally){ally.charge=5;ally.wait=0}else judgment.charge=1}")
elif '--grand' in sys.argv:
    bench=bench.replace("if(i%90===0)setup()", "if(i%90===0){id=i/90;setup();evolved=true;awakeKills=49;awakenKill();awake=.7}")
elif '--ult' in sys.argv:
    bench=bench.replace("if(i%90===0)setup()", "if(i%90===0){id=i/90;setup();awake=.25}")
page=page[:page.index('    title();\n    let last')] + bench + '</script></html>'
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path!='/':return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type','text/html;charset=utf-8')
        self.end_headers()
        self.wfile.write(page.encode())
    def do_POST(self):
        print(self.rfile.read(min(2048,int(self.headers['Content-Length']))).decode(),flush=True)
        self.send_response(204)
        self.end_headers()
        self.server.done=True

with HTTPServer(('127.0.0.1',0),Handler) as server:
    server.timeout=1
    server.done=False
    opening=subprocess.Popen(['xcrun','simctl','openurl','booted',f'http://127.0.0.1:{server.server_port}/'])
    deadline=time.monotonic()+50
    while not server.done and time.monotonic()<deadline:server.handle_request()
    opening.wait(timeout=15)
    if not server.done:raise TimeoutError()
