/* Native orthographic globe. Country polygons: simplified Natural Earth 1:50m. */
(() => {
  'use strict'
  const PI=Math.PI, TAU=2*PI, RAD=PI/180
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
  const palette=['#223965','#215082','#1b699c','#1887af','#16a6b5','#3ac7bb','#7fe9c5']
  const ramp=Array.from({length:101},(_,i)=>{
    const f=i*.01*(palette.length-1),l=Math.min(Math.floor(f),palette.length-2)
    const channels=[1,3,5].map(j=>{
      const c=k=>parseInt(palette[k].slice(j,j+2),16)
      return Math.round(c(l)+(f-l)*(c(l+1)-c(l)))
    })
    return 'rgb('+channels.join(',')+')'
  })
  const tint=value=>Number.isFinite(value)?ramp[clamp(Math.round(value*100),0,100)]:'#293e57'

  // Trig is computed once for each geographic vertex, not during a drag.
  function sphere(points) {
    const xyz=new Float64Array(points.length*3)
    let i=0
    for (let [lon,lat] of points) {
      lat*=RAD; lon*=RAD
      const r=Math.cos(lat)
      xyz[i++]=Math.sin(lon)*r
      xyz[i++]=Math.sin(lat)
      xyz[i++]=Math.cos(lon)*r
    }
    return xyz
  }
  function makeGeometry(data) {
    const centers=new Map(),countries=[]
    for (const f of data.features) {
      const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates
      const key=f.id||f.properties.ISO_A3
      const anchor=f.properties.p
      if (anchor && !centers.has(key)) centers.set(key,anchor)
      countries.push({key,rings:polys.flat().map(sphere)})
    }
    const grid=[]
    for (let lng=-180;lng<180;lng+=15) {
      grid.push(sphere(Array.from({length:91},(_,i)=>[lng,i*2-90])))
    }
    for (let lat=-75;lat<=75;lat+=15) {
      grid.push(sphere(Array.from({length:181},(_,i)=>[i*2-180,lat])))
    }
    return {centers,countries,grid}
  }

  function createGlobe(canvas,geojson,{select,hover}={}) {
    const ctx=canvas.getContext('2d')
    const {centers,countries,grid}=makeGeometry(geojson)
    let width=0,height=0,dpr=1,x=0,y=0,radius=1,scale=1
    let longitude=89,latitude=23,values={},selected=null,over=null,focusPoint=null
    let paths=[],frame=0,animation=0,drag=null,marker=null
    let sy,cy,sx,cx
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
    const listeners=[]
    function listen(type,handler,opts) {
      canvas.addEventListener(type,handler,opts)
      listeners.push(()=>canvas.removeEventListener(type,handler,opts))
    }
    function request() {
      if(!frame) frame=requestAnimationFrame(()=>{frame=0;draw()})
    }
    function view() {
      sy=Math.sin(longitude*RAD); cy=Math.cos(longitude*RAD)
      sx=Math.sin(latitude*RAD); cx=Math.cos(latitude*RAD)
      radius=Math.min(width,height)*.443*scale
    }
    function project(p) {
      const [a,b,c]=sphere([p])
      const z=a*sy+c*cy
      return [x+radius*(a*cy-c*sy),y+radius*(z*sx-b*cx),z*cx+b*sx]
    }
    function drawLine(path,line,closed) {
      // Start on the visible hemisphere. End each clipped arc at the limb.
      let start=-1
      for(let i=0;i<line.length;i+=3){
        if((line[i]*sy+line[i+2]*cy)*cx+line[i+1]*sx>=0){start=i;break}
      }
      if(start===-1)return
      if(!closed)start=0
      let px,py,pz,lastAngle,started=false
      const max=closed?line.length+3:line.length
      for(let i=0;i<max;i+=3){
        const j=(i+start)%line.length
        const a=line[j],b=line[j+1],c=line[j+2],t=a*sy+c*cy
        const u=a*cy-c*sy,v=t*sx-b*cx,w=t*cx+b*sx
        if(i && (pz>=0)!==(w>=0)){
          const k=pz/(pz-w)
          const angle=Math.atan2(py+k*(v-py),px+k*(u-px))
          const ax=x+radius*Math.cos(angle),ay=y+radius*Math.sin(angle)
          if(w<0){
            path.lineTo(ax,ay)
            lastAngle=angle
          } else if(closed) {
            path.arc(x,y,radius,lastAngle,angle,Math.sin(angle-lastAngle)<0)
          } else {
            path.moveTo(ax,ay)
            started=true
          }
        }
        if(w>=0){
          if(!started){path.moveTo(x+radius*u,y+radius*v);started=true}
          else path.lineTo(x+radius*u,y+radius*v)
        }
        px=u;py=v;pz=w
      }
      if(closed)path.closePath()
    }
    function circle(px,py,r,fill,stroke,line=1) {
      ctx.beginPath();ctx.arc(px,py,r,0,TAU)
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke()}
    }
    function glow(px,py,r,colors) {
      const gradient=ctx.createRadialGradient(px,py,0,px,py,r)
      for(const [t,c] of colors)gradient.addColorStop(t,c)
      return gradient
    }
    function frameRing() {
      const r=radius
      const outer=glow(x,y,r*1.13,[[0,'#1579ae00'],[.83,'#238fc822'],[.88,'#36cbfa4a'],[.94,'#1585c718'],[1,'#207de000']])
      circle(x,y,r*1.13,outer)
      const tilt=Math.max(2,r*.017)
      ctx.save();ctx.translate(x,y)
      ctx.strokeStyle='#73bff34a';ctx.lineWidth=.75;ctx.beginPath()
      for(let i=0;i<180;i++){
        const angle=i*TAU/180,a=Math.cos(angle),b=Math.sin(angle)
        const r1=r+tilt*2,r2=r1+tilt*(i%15?i%5?.38:.65:1.75)
        ctx.moveTo(r1*a,r1*b);ctx.lineTo(r2*a,r2*b)
      }
      ctx.stroke()
      circle(0,0,r+tilt*2.02,null,'#4da5e229',.85)
      for(let i=0;i<12;i++){
        const angle=i*TAU/12
        circle(Math.cos(angle)*(r+tilt*3.8),Math.sin(angle)*(r+tilt*3.8),.92,'#9cd8ffac')
      }
      ctx.restore()
    }
    function draw() {
      if(!width||!height)return
      view();ctx.setTransform(dpr,0,0,dpr,0,0)
      ctx.clearRect(0,0,width,height)
      ctx.lineCap='round';ctx.lineJoin='round'
      frameRing()
      const r=radius
      const ocean=glow(x-r*.32,y-r*.42,r*1.58,[[0,'#15395e'],[.38,'#0f2b4a'],[.72,'#071b33'],[1,'#030f25']])
      circle(x,y,r,ocean)
      ctx.save();ctx.clip()
      const mesh=new Path2D()
      for(const line of grid)drawLine(mesh,line,false)
      ctx.strokeStyle='#62baef4f';ctx.lineWidth=.62;ctx.stroke(mesh)
      const outlines=new Path2D(),active=[]
      paths=[]
      for(const country of countries){
        const shape=new Path2D(),key=country.key
        for(const ring of country.rings)drawLine(shape,ring,true)
        paths.push({shape,key})
        ctx.fillStyle=tint(values[key]);ctx.fill(shape,'evenodd')
        outlines.addPath(shape)
        if(key===selected||key===over)active.push({shape,key})
      }
      ctx.strokeStyle='#9bdbf277';ctx.lineWidth=Math.max(.58,scale*.62);ctx.stroke(outlines)
      circle(x,y,r,glow(x,y,r,[[0,'#00122500'],[.58,'#00102b00'],[.88,'#00143238'],[.979,'#00133180'],[1,'#3dbefc6b']]))
      for(const {shape,key} of active){
        const picked=key===selected
        ctx.fillStyle=picked?'#ffb555':'#caf7fc3b'
        ctx.fill(shape,'evenodd')
        ctx.lineWidth=picked?1.35:1.2
        ctx.strokeStyle=picked?'#ffe4a6':'#e3ffff';ctx.stroke(shape)
      }
      marker=null
      if(selected&&focusPoint){
        const [mx,my,depth]=project(focusPoint)
        if(depth>.05) {
          marker=[mx,my]
          circle(mx,my,22,glow(mx,my,22,[[0,'#ffc240a0'],[1,'#f3ab1000']]))
          circle(mx,my,11,'#ffb85025','#ffde9fd9',.85)
          circle(mx,my,5.2,'#ffb555','#172338',1.7)
          circle(mx,my,2.5,'#fff3d1')
        }
      }
      ctx.restore()
      const rim=ctx.createLinearGradient(x-r*.62,y-r,x+r*.76,y+r)
      rim.addColorStop(0,'#acffff');rim.addColorStop(.56,'#4fc5eea5');rim.addColorStop(1,'#19649f99')
      circle(x,y,r,null,rim,1.35)
    }
    function resize(){
      const rect=canvas.getBoundingClientRect()
      width=rect.width;height=rect.height;dpr=Math.min(window.devicePixelRatio||1,2)
      if(!width||!height)return
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
      x=width/2;y=height/2
      request()
    }
    function move(lon,lat,zoom=scale) {
      cancelAnimationFrame(animation)
      const t0=performance.now(),a=longitude,b=latitude,s=scale
      const dx=((lon-a)%360+540)%360-180,dy=clamp(lat,-88,88)-b
      const tick=now=>{
        const t=reduce.matches?1:clamp((now-t0)/610,0,1)
        const u=t*t*(3-2*t)
        longitude=a+dx*u;latitude=b+dy*u;scale=s+(zoom-s)*u
        request()
        if(t<1)animation=requestAnimationFrame(tick)
      }
      tick(t0)
    }
    function update(input={}){
      if(input.values)values=input.values
      if('selected'in input)selected=input.selected
      const pt=Number.isFinite(input.lon)&&Number.isFinite(input.lat)?[input.lon,input.lat]:null
      focusPoint=selected?(pt||centers.get(selected)||null):null
      if(input.focus&&(focusPoint||pt))move(...(focusPoint||pt))
      request()
    }
    function zoom(factor){
      cancelAnimationFrame(animation)
      scale=clamp(scale*factor,.75,4.5);request()
    }
    function reset(){move(89,23,1)}
    function hit(px,py){
      if(marker&&Math.hypot(px-marker[0],py-marker[1])<8)return selected
      if(Math.hypot(px-x,py-y)>radius)return null
      for(const {shape,key} of paths){
        if(ctx.isPointInPath(shape,px*dpr,py*dpr,'evenodd'))return key
      }
      return null
    }
    function point(e){
      const rect=canvas.getBoundingClientRect()
      return [e.clientX-rect.left,e.clientY-rect.top]
    }
    function clear(){
      if(over){over=null;request()}
      canvas.style.cursor=drag?'grabbing':'grab'
      hover?.(null,0,0)
    }
    canvas.style.touchAction='none'
    canvas.style.cursor='grab'
    if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0
    listen('pointerdown',e=>{
      if(e.button!==0||drag)return
      cancelAnimationFrame(animation)
      canvas.setPointerCapture(e.pointerId)
      drag={pointer:e.pointerId,pt:point(e),lon:longitude,lat:latitude,rot:false}
      clear()
    })
    listen('pointermove',e=>{
      const [px,py]=point(e)
      if(drag){
        if(e.pointerId!==drag.pointer)return
        const dx=px-drag.pt[0],dy=py-drag.pt[1]
        if(Math.hypot(dx,dy)>4)drag.rot=true
        if(drag.rot){
          longitude=drag.lon-dx/radius*68
          latitude=clamp(drag.lat+dy/radius*68,-88,88)
          request()
        }
      }else{
        const id=hit(px,py)
        if(over!==id){over=id;request()}
        canvas.style.cursor=id?'pointer':'grab'
        hover?.(id,px,py)
      }
    })
    listen('pointerup',e=>{
      if(!drag||e.pointerId!==drag.pointer)return
      const click=!drag.rot
      drag=null;clear()
      if(click){const id=hit(...point(e));if(id)select?.(id)}
    })
    listen('pointercancel',()=>{drag=null;clear()})
    listen('pointerleave',()=>{if(!drag)clear()})
    listen('wheel',e=>{
      if(!e.ctrlKey&&!e.metaKey&&document.activeElement!==canvas)return
      e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.002))
    },{passive:false})
    listen('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return
      const action={
        ArrowLeft:()=>move(longitude-18,latitude),ArrowRight:()=>move(longitude+18,latitude),
        ArrowUp:()=>move(longitude,latitude+13),ArrowDown:()=>move(longitude,latitude-13),
        '+':()=>zoom(1.25),'=':()=>zoom(1.25),'-':()=>zoom(.8),Home:reset,
        Enter:()=>{const id=hit(x,y);if(id)select?.(id)}
      }[e.key]
      if(action){e.preventDefault();action()}
    })
    const observer=new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    return {update,zoom,reset,resize,destroy(){
      observer.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(animation)
      for(const remove of listeners)remove()
    }}
  }
  window.createGlobe=createGlobe
})()
