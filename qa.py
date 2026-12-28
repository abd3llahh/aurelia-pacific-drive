from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 a=b.new_page(viewport={'width':768,'height':432})
 errors=[]
 a.on('console',lambda m:print(m.text[:400]));a.on('pageerror',lambda m:errors.append(str(m)))
 a.goto('file://'+os.path.abspath('docs/index.html')+'#qa')
 print(a.evaluate("""()=>{
 let {action:A,render:R,tick:T,control:C,courses}=test
 A('ArrowUp');A('Enter');A('ArrowLeft');A('ArrowDown');A('ArrowRight');A('ArrowDown');A('ArrowLeft');A('Escape')
 A('KeyG');A('ArrowRight');A('ArrowDown');A('ArrowRight');A('Escape')
 A('Enter');A('KeyM');R(.016);A('KeyM')
 for(let i=0;i<5;i++){A('KeyC');R(.016)}
 A('Escape');A('ArrowUp');A('Enter')
 let output=[]
 for(let j=1;j<=4;j++){
 A('ArrowDown');A('Enter')
 for(let i=0;i<32000&&test.state.menu==='';i++){
 let {p,event:e}=test.state
 if(j<4){
 let [x,z]=courses[j-1][1][e.index],d=Math.hypot(x-p.x,z-p.z)
 let ang=Math.atan2(x-p.x,p.z-z)-p.a,angle=Math.atan2(Math.sin(ang),Math.cos(ang))
 let target=Math.min(32,8+d*.24)/(1+Math.abs(angle))
 C(p.v<target,p.v>target+1,Math.min(1,Math.max(-1,angle*2.4)))
 }else C(false,false,0)
 T(1/120)
 }
 output.push(test.state.event)
 if(test.state.menu!=='result')throw Error(JSON.stringify(test.state))
 A('ArrowDown');A('Enter');R(.016);A('Escape');A('Escape')
 }
 return output
 }"""))
 a.reload()
 print(a.evaluate('test.state.cfg'))
 assert a.evaluate('Object.keys(test.state.cfg.best).length===4&&test.state.cfg.id===1')
 a.screenshot(path='wet.jpg')
 print(errors)
 assert not errors
 b.close()
