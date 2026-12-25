/* Lienzo que se pega a la foto de portada y sigue su encuadre. Coordenadas en píxeles de la foto (W×H). */
function escena(W,H,dibuja,opc){
  opc=opc||{};var hero=document.querySelector('.hero'),med=hero&&hero.querySelector('.hero-media'),im=med&&med.querySelector('.hero-img');if(!im)return null;
  var cv=document.createElement('canvas'),c=cv.getContext('2d');cv.className='esc';cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';im.insertAdjacentElement('afterend',cv);
  var RM=matchMedia('(prefers-reduced-motion:reduce)').matches,M={},t=0,ult=0,raf=0,vis=true;
  function mide(){var w=med.clientWidth,h=med.clientHeight,d=Math.min(devicePixelRatio||1,1.5),cw=Math.round(w*d),ch=Math.round(h*d);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
    var k=Math.max(w/W,h/H),op=getComputedStyle(im).objectPosition.split(' '),px=parseFloat(op[0])/100,py=parseFloat(op[1]===undefined?'50':op[1])/100;if(isNaN(px))px=.5;if(isNaN(py))py=.5;
    M={k:k,x:(w-W*k)*px,y:(h-H*k)*py,d:d,x0:-(w-W*k)*px/k,x1:(w-(w-W*k)*px)/k,movil:w<860}}
  function cuadro(dt){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(M.k*M.d,0,0,M.k*M.d,M.x*M.d,M.y*M.d);dibuja(c,t,dt,M)}
  function bucle(ms){raf=0;if(!vis)return;var n=ms/1000,dt=Math.min(.05,n-ult||.016);ult=n;t+=dt;cv.style.transform=im.style.transform;cv.style.transformOrigin=im.style.transformOrigin;cuadro(dt);raf=requestAnimationFrame(bucle)}
  mide();new ResizeObserver(function(){mide();if(RM)cuadro(0)}).observe(med);
  if(RM){setTimeout(function(){cuadro(0)},400);im.addEventListener('load',function(){cuadro(0)});return {quieto:true}}
  new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!raf)raf=requestAnimationFrame(bucle)}).observe(hero);
  function pos(e){var r=med.getBoundingClientRect();return {x:(e.clientX-r.left-M.x)/M.k,y:(e.clientY-r.top-M.y)/M.k}}
  if(opc.toca)hero.addEventListener('click',function(e){if(!e.target.closest('button,a,input'))opc.toca(pos(e))});
  return {hasta:function(s,p){/* prueba */vis=false;for(var i=0;i<s*60;i++){t+=1/60;cuadro(1/60)}}};
}
function capas(o){var r={};Object.keys(o).forEach(function(k){r[k]=new Image();r[k].src='img/'+o[k]+'.webp'});return r}
function lista(L){return Object.keys(L).every(function(k){return L[k].complete&&L[k].naturalWidth})}
/* ── destello en la sonrisa, cada cinco segundos ── */
(function(){
  var D=[[872,364,1],[836,386,.5],[906,344,.42]];
  function est(c,x,y,r,g,a){c.save();c.translate(x,y);c.rotate(g);var h=c.createRadialGradient(0,0,0,0,0,r*.55);h.addColorStop(0,'rgba(255,255,255,'+.75*a+')');h.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=h;c.fillRect(-r,-r,r*2,r*2);c.fillStyle='rgba(255,255,255,'+a+')';c.beginPath();for(var i=0;i<4;i++){var q=i*Math.PI/2;c.lineTo(Math.cos(q)*r,Math.sin(q)*r);c.lineTo(Math.cos(q+Math.PI/4)*r*.09,Math.sin(q+Math.PI/4)*r*.09)}c.closePath();c.fill();c.restore()}
  window.BRILLO=escena(2000,875,function(c,t,dt){if(!dt)return;D.forEach(function(d,i){var u=((t+3.2)%6-i*.62)/.9;if(u<=0||u>=1)return;var s=Math.sin(u*Math.PI);est(c,d[0],d[1],84*d[2]*s,u*.9-.2,Math.min(1,s*1.3))})});
})();
