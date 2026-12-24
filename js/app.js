(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────── datos ficticios de demostración ───────── */
var PAC=[
 {id:'P-1041',n:'María Jaramillo', doc:'1712345678',last:'12 nov 2026',plan:'Rehabilitación',saldo:120,tel:'099 123 4567'},
 {id:'P-1042',n:'Luis Cedeño',     doc:'0923456789',last:'28 nov 2026',plan:'Ortodoncia',    saldo:0,  tel:'098 765 4321'},
 {id:'P-1043',n:'Andrea Pérez',    doc:'1709876543',last:'02 dic 2026',plan:'—',             saldo:0,  tel:'096 555 1212'},
 {id:'P-1044',n:'Jorge Chiriboga', doc:'1802233445',last:'19 oct 2026',plan:'Implante 36',   saldo:380,tel:'097 400 8899'},
 {id:'P-1045',n:'Verónica Loor',   doc:'1311223344',last:'30 nov 2026',plan:'Carillas',      saldo:0,  tel:'099 888 7766'},
 {id:'P-1046',n:'Diego Salazar',   doc:'1719998877',last:'—',          plan:'—',             saldo:0,  tel:'098 222 3344'}
];
var PRO=[{id:'d1',n:'Dra. C. Villacís',e:'Odontología general'},{id:'d2',n:'Dr. R. Andrade',e:'Ortodoncia'},{id:'d3',n:'Dra. P. Noboa',e:'Implantología'}];
var SRV=[
 {id:'s1',n:'Valoración y diagnóstico',d:'30 min · incluye panorámica',p:25},
 {id:'s2',n:'Profilaxis y fluorización',d:'45 min · limpieza profunda',p:40},
 {id:'s3',n:'Resina estética',d:'60 min · por pieza',p:45},
 {id:'s4',n:'Blanqueamiento en consultorio',d:'90 min · dos sesiones',p:180}
];
/* estado marcado por FORMA (glifo) y valor de fondo; el acento solo en "caries" */
var EST=[
 {k:'sano',      n:'Sano · limpiar marca', g:'',  t:null,                      p:0},
 {k:'caries',    n:'Caries',               g:'●', t:'Resina estética',         p:45},
 {k:'obturado',  n:'Obturado',             g:'■', t:'Control de obturación',   p:15},
 {k:'corona',    n:'Corona',               g:'◻', t:'Corona de porcelana',     p:380},
 {k:'endodoncia',n:'Endodoncia',           g:'✛', t:'Tratamiento de conducto', p:220},
 {k:'ausente',   n:'Ausente',              g:'✕', t:'Implante unitario',       p:900},
 {k:'implante',  n:'Implante',             g:'◆', t:'Control de implante',     p:30}
];
var UP=[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
var LOW=[48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];
var INV=[
 {n:'Anestésico lidocaína 2%',l:'LT-2291',s:8,m:60,c:42,u:'cartuchos'},
 {n:'Resina compuesta A2',    l:'LT-1180',s:23,m:40,c:18,u:'jeringas'},
 {n:'Guantes de nitrilo M',   l:'LT-4410',s:420,m:600,c:310,u:'unidades'},
 {n:'Fresas diamantadas',     l:'LT-0902',s:14,m:50,c:22,u:'unidades'},
 {n:'Ionómero de vidrio',     l:'LT-3344',s:31,m:35,c:9, u:'frascos'},
 {n:'Película radiográfica',  l:'LT-7781',s:6, m:80,c:55,u:'unidades'}
];
var HH=['08:00','09:00','10:00','11:00','12:00','14:00','15:00','16:00','17:00'];
var SIL=['Sillón 1','Sillón 2','Sillón 3'];
var CITAS=[
 {h:'09:00',s:0,p:'María Jaramillo', pr:'Resina 16',         st:'Confirmada',   c:''},
 {h:'10:00',s:1,p:'Luis Cedeño',     pr:'Control ortodoncia',st:'Confirmada',   c:''},
 {h:'11:00',s:0,p:'Andrea Pérez',    pr:'Profilaxis',        st:'Por confirmar',c:'ten'},
 {h:'12:00',s:2,p:'Diego Salazar',   pr:'Valoración',        st:'Primera vez',  c:'sec'},
 {h:'15:00',s:1,p:'Jorge Chiriboga', pr:'Implante 36',       st:'Confirmada',   c:''},
 {h:'16:00',s:2,p:'Verónica Loor',   pr:'Carillas 11-21',    st:'Confirmada',   c:''}
];
var Q=[
 {c:'PR-0042',p:'Jorge Chiriboga',i:3,a:1340,st:'Vencido',       d:'28 oct 2026'},
 {c:'PR-0051',p:'María Jaramillo',i:5,a:585, st:'En seguimiento',d:'12 nov 2026'},
 {c:'PR-0054',p:'Verónica Loor',  i:2,a:220, st:'Aceptado',      d:'30 nov 2026'},
 {c:'PR-0056',p:'Luis Cedeño',    i:4,a:1720,st:'En seguimiento',d:'02 dic 2026'}
];
var ODO={
 'P-1041':{16:'caries',26:'obturado',36:'endodoncia',11:'corona',47:'caries'},
 'P-1042':{14:'obturado',24:'obturado'},
 'P-1043':{},
 'P-1044':{36:'ausente',37:'caries',46:'corona'},
 'P-1045':{12:'corona',11:'corona',21:'corona',22:'corona'},
 'P-1046':{}
};
var S={pac:'P-1041',brush:'caries',bk:{step:1,s:null,p:null,h:null}};

/* ───────── utilidades ───────── */
function money(n){return '$'+n.toLocaleString('es-EC');}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function est(k){for(var i=0;i<EST.length;i++)if(EST[i].k===k)return EST[i];return EST[0];}
function pac(id){for(var i=0;i<PAC.length;i++)if(PAC[i].id===id)return PAC[i];return PAC[0];}
function ini(n){return n.split(' ').map(function(w){return w[0];}).slice(0,2).join('');}
function note(m){
  var e=document.createElement('div');e.className='note';e.textContent=m;$('#notes').appendChild(e);
  setTimeout(function(){e.style.transition='opacity .4s';e.style.opacity='0';setTimeout(function(){e.remove();},420);},3400);
}

/* ───────── nav / vistas ───────── */
window.addEventListener('scroll',function(){ $('#nav').classList.toggle('stuck', window.scrollY>24 || $('#v-app').classList.contains('active')); },{passive:true});
function view(v){
  var site=v==='site';
  $('#v-site').classList.toggle('active',site);
  $('#v-app').classList.toggle('active',!site);
  $('#t-site').setAttribute('aria-selected',site?'true':'false');
  $('#t-app').setAttribute('aria-selected',site?'false':'true');
  $('#navl').style.display=site?'':'none';
  $('#nav').classList.toggle('stuck',!site);
  window.scrollTo(0,0);
}
$('#t-site').addEventListener('click',function(){view('site');});
$('#t-app').addEventListener('click',function(){view('app');});
function mod(m){
  $$('.mod').forEach(function(x){x.classList.toggle('active',x.id==='m-'+m);});
  $$('.mi').forEach(function(b){ if(b.getAttribute('data-m')===m) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
}
$$('.mi').forEach(function(b){b.addEventListener('click',function(){mod(b.getAttribute('data-m'));});});
$$('[data-goto]').forEach(function(b){b.addEventListener('click',function(){mod(b.getAttribute('data-goto'));});});
$$('[data-go]').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();view('app');mod(b.getAttribute('data-go'));});});
$$('[data-note]').forEach(function(b){b.addEventListener('click',function(){note(b.getAttribute('data-note'));});});

/* ───────── reveal ───────── */
if('IntersectionObserver' in window && !RM){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px'});
  $$('.rv').forEach(function(el){io.observe(el);});
}else{ $$('.rv').forEach(function(el){el.classList.add('in');}); }

/* ───────── composición axonométrica (3D-ready) ───────── */
(function(){
  var box=$('#axo'), sc=$('#axoScene'); if(!box||!sc) return;
  var rx=58, rz=-38, drag=false, px=0, py=0;
  function apply(){ sc.style.transform='rotateX('+rx+'deg) rotateZ('+rz+'deg)'; }
  box.addEventListener('pointerdown',function(e){drag=true;px=e.clientX;py=e.clientY;box.setPointerCapture(e.pointerId);});
  box.addEventListener('pointermove',function(e){
    if(!drag) return;
    rz+= (e.clientX-px)*.4; rx+= (py-e.clientY)*.25;
    rx=Math.max(40,Math.min(78,rx)); rz=Math.max(-70,Math.min(-6,rz));
    px=e.clientX; py=e.clientY; apply();
  });
  ['pointerup','pointercancel','pointerleave'].forEach(function(t){box.addEventListener(t,function(){drag=false;});});
  box.addEventListener('keydown',function(e){
    var k=e.key;
    if(k==='ArrowLeft'){rz=Math.max(-70,rz-6);} else if(k==='ArrowRight'){rz=Math.min(-6,rz+6);}
    else if(k==='ArrowUp'){rx=Math.min(78,rx+4);} else if(k==='ArrowDown'){rx=Math.max(40,rx-4);} else return;
    e.preventDefault(); apply();
  });
})();

/* ───────── reserva (sitio) ───────── */
function book(){
  var b=S.bk, h='';
  $$('#bs i').forEach(function(el,i){el.classList.toggle('on', i<b.step);});
  if(b.step===1){
    h+='<p class="xs soft" style="text-transform:uppercase;letter-spacing:.16em;margin-bottom:10px">Paso 1 · ¿Qué necesita?</p>';
    SRV.forEach(function(s){
      h+='<button class="opt" data-s="'+s.id+'" aria-pressed="'+(b.s===s.id)+'"><span><span class="t">'+s.n+'</span><span class="d">'+s.d+'</span></span><span class="p">'+money(s.p)+'</span></button>';
    });
  } else if(b.step===2){
    h+='<p class="xs soft" style="text-transform:uppercase;letter-spacing:.16em;margin-bottom:10px">Paso 2 · Profesional</p>';
    PRO.forEach(function(p){
      h+='<button class="opt" data-p="'+p.id+'" aria-pressed="'+(b.p===p.id)+'"><span><span class="t">'+p.n+'</span><span class="d">'+p.e+'</span></span></button>';
    });
    h+='<div style="margin-top:20px"><button class="quiet small" data-b="1">← Atrás</button></div>';
  } else if(b.step===3){
    var taken={'10:00':1,'15:00':1};
    h+='<p class="xs soft" style="text-transform:uppercase;letter-spacing:.16em;margin-bottom:12px">Paso 3 · Viernes 4 de diciembre</p><div class="slots">';
    HH.forEach(function(x){h+='<button class="slot" data-h="'+x+'" '+(taken[x]?'disabled':'')+' aria-pressed="'+(b.h===x)+'">'+x+'</button>';});
    h+='</div><div class="row between" style="margin-top:24px"><button class="quiet small" data-b="2">← Atrás</button>'+
       '<button class="btn btn-1 btn-s" id="bOk" '+(b.h?'':'disabled style="opacity:.4;pointer-events:none"')+'>Confirmar cita</button></div>';
  } else {
    var s=null,p=null; SRV.forEach(function(x){if(x.id===b.s)s=x;}); PRO.forEach(function(x){if(x.id===b.p)p=x;});
    h+='<div class="done"><div class="mk"></div><h3>Cita reservada</h3>'+
       '<p class="small soft" style="margin:12px auto 24px;max-width:36ch">'+esc(s?s.n:'')+' con '+esc(p?p.n:'')+', viernes 4 de diciembre a las '+esc(b.h)+'. La confirmación sale por WhatsApp.</p>'+
       '<button class="btn btn-2 btn-s" id="bAgain">Reservar otra</button></div>';
  }
  $('#bookBody').innerHTML=h;
  $$('#bookBody [data-s]').forEach(function(e){e.addEventListener('click',function(){S.bk.s=e.getAttribute('data-s');S.bk.step=2;book();});});
  $$('#bookBody [data-p]').forEach(function(e){e.addEventListener('click',function(){S.bk.p=e.getAttribute('data-p');S.bk.step=3;book();});});
  $$('#bookBody [data-h]').forEach(function(e){e.addEventListener('click',function(){S.bk.h=e.getAttribute('data-h');book();});});
  $$('#bookBody [data-b]').forEach(function(e){e.addEventListener('click',function(){S.bk.step=parseInt(e.getAttribute('data-b'),10);book();});});
  var ok=$('#bOk'); if(ok) ok.addEventListener('click',function(){S.bk.step=4;book();note('Cita confirmada y enviada a la agenda del Sillón 1');});
  var ag=$('#bAgain'); if(ag) ag.addEventListener('click',function(){S.bk={step:1,s:null,p:null,h:null};book();});
}

/* ───────── drawer ───────── */
function open(t,b,f){
  $('#dwT').textContent=t; $('#dwB').innerHTML=b; $('#dwF').innerHTML=f||'';
  $('#dw').classList.add('on'); $('#scrim').classList.add('on');
  $$('#dwF [data-act]').forEach(function(btn){btn.addEventListener('click',function(){close();note(btn.getAttribute('data-act'));});});
}
function close(){$('#dw').classList.remove('on');$('#scrim').classList.remove('on');}
$('#dwX').addEventListener('click',close); $('#scrim').addEventListener('click',close);
document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});

function newApt(h,s){
  var o=function(a,sel){return a.map(function(x){return '<option'+(x===sel?' selected':'')+'>'+x+'</option>';}).join('');};
  open('Nueva cita',
   '<div class="fld"><label>Paciente</label><select>'+o(PAC.map(function(p){return p.n;}))+'</select></div>'+
   '<div class="fld"><label>Procedimiento</label><select>'+o(SRV.map(function(x){return x.n;}))+'</select></div>'+
   '<div class="fld"><label>Profesional</label><select>'+o(PRO.map(function(x){return x.n;}))+'</select></div>'+
   '<div class="row" style="gap:16px;align-items:flex-start"><div class="fld" style="flex:1"><label>Hora</label><select>'+o(HH,h)+'</select></div>'+
   '<div class="fld" style="flex:1"><label>Sillón</label><select>'+o(SIL,SIL[s])+'</select></div></div>'+
   '<div class="fld"><label>Notas clínicas</label><textarea rows="3" placeholder="Alergias, medicación, observaciones"></textarea></div>'+
   '<p class="xs soft">El recordatorio automático sale 24 horas antes.</p>',
   '<button class="btn btn-2 btn-s" data-act="Cita descartada">Cancelar</button>'+
   '<button class="btn btn-1 btn-s" data-act="Cita agendada y recordatorio programado">Agendar</button>');
}
$$('[data-newapt]').forEach(function(b){b.addEventListener('click',function(){newApt('09:00',0);});});

function showApt(h,s){
  var c=null; CITAS.forEach(function(x){if(x.h===h&&x.s===s)c=x;}); if(!c)return;
  var p=null; PAC.forEach(function(x){if(x.n===c.p)p=x;});
  open('Cita · '+c.h,
   '<div class="row" style="gap:14px;margin-bottom:24px"><span class="ini" style="width:44px;height:44px">'+ini(c.p)+'</span>'+
   '<div><h4>'+esc(c.p)+'</h4><div class="xs soft" style="margin-top:2px">'+(p?p.doc+' · '+p.tel:'')+'</div></div></div>'+
   '<div class="dl"><dt>Procedimiento</dt><dd>'+esc(c.pr)+'</dd></div>'+
   '<div class="dl"><dt>Sillón</dt><dd>'+SIL[c.s]+'</dd></div>'+
   '<div class="dl"><dt>Estado</dt><dd>'+c.st+'</dd></div>'+
   '<div class="dl" style="border-bottom:0"><dt>Saldo</dt><dd>'+(p?money(p.saldo):'$0')+'</dd></div>'+
   '<p class="xs soft" style="margin-top:20px">Al cerrar la atención se descuentan insumos del stock y se actualiza el odontograma del paciente.</p>',
   '<button class="btn btn-2 btn-s" data-act="Cita reprogramada">Reprogramar</button>'+
   '<button class="btn btn-1 btn-s" data-act="Atención iniciada en '+SIL[c.s]+'">Iniciar atención</button>');
}

/* ───────── módulos ───────── */
function dash(){
  $('#kApt').textContent=CITAS.length;
  var occ=Math.round(CITAS.length/(HH.length*SIL.length)*100*2.2); if(occ>97)occ=86;
  $('#kOcc').textContent=occ+'%'; $('#kOccBar').style.width=occ+'%';
  $('#cApt').textContent=CITAS.length; $('#cPac').textContent=PAC.length;
  $('#tbNext').innerHTML=CITAS.slice(0,5).map(function(c){
    var cls=c.st==='Confirmada'?'on':(c.st==='Primera vez'?'':'ring');
    return '<tr class="cl" data-a="'+c.h+'|'+c.s+'"><td class="mono">'+c.h+'</td>'+
      '<td><span class="who"><span class="ini">'+ini(c.p)+'</span>'+esc(c.p)+'</span></td>'+
      '<td>'+esc(c.pr)+'</td><td>'+SIL[c.s]+'</td><td><span class="tag '+cls+'">'+c.st+'</span></td></tr>';
  }).join('');
  $$('#tbNext tr').forEach(function(tr){tr.addEventListener('click',function(){var k=tr.getAttribute('data-a').split('|');showApt(k[0],parseInt(k[1],10));});});
}
function agenda(){
  var h='<div class="hd"></div>';
  SIL.forEach(function(s){h+='<div class="hd">'+s+'</div>';});
  HH.forEach(function(t){
    h+='<div class="tm">'+t+'</div>';
    SIL.forEach(function(s,i){
      var c=null; CITAS.forEach(function(x){if(x.h===t&&x.s===i)c=x;});
      h+='<div class="cl2">';
      h+= c ? '<button class="apt '+c.c+'" data-a="'+t+'|'+i+'"><span class="n">'+esc(c.p)+'</span><span class="t">'+esc(c.pr)+'</span></button>'
            : '<button class="add" data-n="'+t+'|'+i+'" aria-label="Agendar '+t+' en '+s+'">Reservar</button>';
      h+='</div>';
    });
  });
  $('#ag').innerHTML=h;
  $$('#ag [data-a]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-a').split('|');showApt(k[0],parseInt(k[1],10));});});
  $$('#ag [data-n]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-n').split('|');newApt(k[0],parseInt(k[1],10));});});
}
function pacientes(f){
  f=(f||'').toLowerCase();
  $('#tbPac').innerHTML=PAC.filter(function(p){return !f||p.n.toLowerCase().indexOf(f)>-1||p.doc.indexOf(f)>-1;}).map(function(p){
    var m=Object.keys(ODO[p.id]||{}).length;
    return '<tr class="cl" data-p="'+p.id+'">'+
     '<td><span class="who"><span class="ini">'+ini(p.n)+'</span><span>'+esc(p.n)+'<br><span class="xs soft">'+p.id+' · '+m+' piezas marcadas</span></span></span></td>'+
     '<td class="mono">'+p.doc+'</td><td>'+p.last+'</td>'+
     '<td>'+(p.plan==='—'?'<span class="soft">—</span>':'<span class="tag ring">'+esc(p.plan)+'</span>')+'</td>'+
     '<td class="mono">'+(p.saldo?money(p.saldo):money(0))+'</td><td style="text-align:right"><span class="xs soft">Abrir →</span></td></tr>';
  }).join('');
  $$('#tbPac tr').forEach(function(tr){tr.addEventListener('click',function(){
    S.pac=tr.getAttribute('data-p'); $('#selPac').value=S.pac; mod('clin'); odo(); note('Ficha de '+pac(S.pac).n+' abierta');
  });});
}
$('#q').addEventListener('input',function(e){pacientes(e.target.value);});

function palette(){
  $('#pal').innerHTML=EST.map(function(s){
    return '<button class="pal" data-k="'+s.k+'" aria-pressed="'+(S.brush===s.k)+'">'+
      '<span class="g" style="'+(s.k==='caries'?'color:var(--accent)':'')+'">'+(s.g||'—')+'</span>'+
      '<span class="lb">'+s.n+'</span>'+(s.p?'<span class="pr">'+money(s.p)+'</span>':'')+'</button>';
  }).join('');
  $$('#pal .pal').forEach(function(b){b.addEventListener('click',function(){S.brush=b.getAttribute('data-k');palette();});});
}
function tooth(n){
  var k=(ODO[S.pac]||{})[n]||'sano', e=est(k);
  return '<button class="th" data-t="'+n+'" data-s="'+k+'" title="Pieza '+n+' · '+e.n+'" aria-label="Pieza '+n+', '+e.n+'">'+
    '<span class="g">'+(e.g||'')+'</span><span class="nn">'+n+'</span></button>';
}
function odo(){
  var p=pac(S.pac);
  $('#odoName').textContent=p.n+' · '+p.id;
  $('#qUp').innerHTML=UP.map(tooth).join('');
  $('#qLow').innerHTML=LOW.map(tooth).join('');
  $$('.th').forEach(function(b){b.addEventListener('click',function(){
    var n=b.getAttribute('data-t');
    if(!ODO[S.pac])ODO[S.pac]={};
    if(S.brush==='sano')delete ODO[S.pac][n]; else ODO[S.pac][n]=S.brush;
    odo();
  });});
  plan();
}
function plan(){
  var m=ODO[S.pac]||{}, it=[], tot=0;
  Object.keys(m).sort(function(a,b){return a-b;}).forEach(function(n){
    var e=est(m[n]); if(e.t){it.push({n:n,t:e.t,p:e.p});tot+=e.p;}
  });
  $('#pCount').textContent=it.length+(it.length===1?' ítem':' ítems');
  $('#pTotal').textContent=money(tot);
  $('#pList').innerHTML=it.length?it.map(function(i){
    return '<li><span class="mono soft" style="width:26px">'+i.n+'</span><span>'+esc(i.t)+'</span><span class="a">'+money(i.p)+'</span></li>';
  }).join(''):'<li style="border-bottom:0"><span class="small soft">Sin piezas marcadas. Elija un estado y haga clic sobre un diente.</span></li>';
}
$('#selPac').innerHTML=PAC.map(function(p){return '<option value="'+p.id+'">'+p.n+'</option>';}).join('');
$('#selPac').addEventListener('change',function(e){S.pac=e.target.value;odo();});
$('#bClear').addEventListener('click',function(){ODO[S.pac]={};odo();note('Odontograma limpiado');});
$('#bSave').addEventListener('click',function(){note('Plan guardado en la historia clínica de '+pac(S.pac).n);});
$('#b3d').addEventListener('click',function(){note('Vista 3D: el contenedor data-3d-slot está listo para montar la arcada en glTF');});
$('#bQuote').addEventListener('click',function(){
  var m=ODO[S.pac]||{},tot=0,it=0;
  Object.keys(m).forEach(function(n){var e=est(m[n]);if(e.t){tot+=e.p;it++;}});
  if(!it){note('Marque al menos una pieza para generar el presupuesto');return;}
  var code='PR-00'+(57+Q.length);
  Q.unshift({c:code,p:pac(S.pac).n,i:it,a:tot,st:'En seguimiento',d:'03 dic 2026'});
  quotes(); mod('pres'); note('Presupuesto '+code+' generado por '+money(tot));
});

function quotes(){
  var o=0,a=0; Q.forEach(function(q){if(q.st==='En seguimiento'){o++;a+=q.a;}});
  $('#kqO').textContent=o; $('#kqA').textContent=money(a);
  $('#tbQ').innerHTML=Q.map(function(q,i){
    var cls=q.st==='Aceptado'?'sq':(q.st==='Vencido'?'on':'ring');
    return '<tr class="cl" data-i="'+i+'"><td class="mono">'+q.c+'</td>'+
      '<td><span class="who"><span class="ini">'+ini(q.p)+'</span>'+esc(q.p)+'</span></td>'+
      '<td>'+q.i+'</td><td class="mono">'+money(q.a)+'</td>'+
      '<td><span class="tag '+cls+'">'+q.st+'</span></td><td class="soft">'+q.d+'</td></tr>';
  }).join('');
  $$('#tbQ tr').forEach(function(tr){tr.addEventListener('click',function(){
    var q=Q[parseInt(tr.getAttribute('data-i'),10)];
    open('Presupuesto '+q.c,
      '<div class="dl"><dt>Paciente</dt><dd>'+esc(q.p)+'</dd></div>'+
      '<div class="dl"><dt>Ítems</dt><dd>'+q.i+' procedimientos</dd></div>'+
      '<div class="dl"><dt>Monto</dt><dd>'+money(q.a)+'</dd></div>'+
      '<div class="dl" style="border-bottom:0"><dt>Vigencia</dt><dd>30 días desde '+q.d+'</dd></div>'+
      '<p class="xs soft" style="margin-top:20px">Opciones de pago: contado con 8% de descuento, o 3 y 6 cuotas sin interés con tarjeta.</p>',
      '<button class="btn btn-2 btn-s" data-act="PDF enviado al paciente">Enviar PDF</button>'+
      '<button class="btn btn-1 btn-s" data-act="Presupuesto marcado como aceptado">Marcar aceptado</button>');
  });});
}
function inv(){
  $('#tbInv').innerHTML=INV.map(function(i){
    var pc=Math.round(i.s/i.m*100), low=pc<45;
    return '<tr><td>'+esc(i.n)+'</td><td class="mono soft">'+i.l+'</td>'+
      '<td class="mono">'+i.s+' '+i.u+'</td>'+
      '<td><span class="lvl '+(low?'low':'')+'"><span class="tr"><i style="width:'+pc+'%"></i></span><span class="xs soft">'+pc+'%</span></span></td>'+
      '<td class="mono">'+i.c+'</td>'+
      '<td><span class="tag '+(pc<20?'on':(low?'ring':'sq'))+'">'+(pc<20?'Reponer':(low?'Bajo':'Óptimo'))+'</span></td></tr>';
  }).join('');
}
function cfg(){
  var t=[['--bg','#F6F4EF'],['--surface','#E7EDEF'],['--surface-2','#DBE4E7'],['--ink','#141A18'],['--ink-soft','#4C5651'],['--line','#CCD7DA'],['--line-ui','#7A8C90'],['--accent','#1E6A74'],['--accent-2','#B0714A']];
  $('#tok').innerHTML=t.map(function(x){return '<div><div class="sw" style="background:'+x[1]+'"></div><div class="m">'+x[0]+'<br>'+x[1]+'</div></div>';}).join('');
  var sw=[['Recordatorios por WhatsApp',1],['Facturación electrónica (SRI)',1],['Reserva en línea pública',1],['Firma digital de consentimientos',0],['Visor 3D de arcada en glTF',0],['Multi-sede',1]];
  $('#sws').innerHTML=sw.map(function(s){
    return '<div class="sw-row"><span>'+s[0]+'</span><span class="tgl" role="switch" tabindex="0" aria-checked="'+(s[1]?'true':'false')+'" aria-label="'+s[0]+'"></span></div>';
  }).join('');
  $$('#sws .tgl').forEach(function(el){
    function t(){el.setAttribute('aria-checked', el.getAttribute('aria-checked')==='true'?'false':'true');}
    el.addEventListener('click',t);
    el.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();t();}});
  });
}

book();dash();agenda();pacientes('');palette();odo();quotes();inv();cfg();

/* ───────── recorrido con scroll: la arcada se revisa y se trata ───────── */
(function(){
  var acts=document.getElementById('recorrido');
  if(!acts) return;
  var CXX=600, R=200, GUMU=430, MIRROR=940, TW=34, TH=46, N=16;
  var HALL={3:'caries',5:'caries',19:'caries',27:'caries',12:'ausente'}; /* indices 0..31 */
  var FASES=[['Diagnóstico',2],['Plan aprobado',3],['Tratamiento',4],['Alta',5]];

  function toothG(i,ang,lower){
    var y=GUMU-R-TH/2;
    return '<g class="th" data-i="'+i+'" opacity="0" transform="rotate('+ang+' '+CXX+' '+GUMU+')">'
      +'<rect x="'+(CXX-TW/2)+'" y="'+y+'" width="'+TW+'" height="'+TH+'" rx="7" fill="#FBFAF7" stroke="#7E8C84" stroke-width="1.1"/>'
      +'<circle class="mk" cx="'+CXX+'" cy="'+(y+TH/2)+'" r="7" fill="#1E6A74" opacity="0"'+(lower?' transform="rotate(180 '+CXX+' '+(y+TH/2)+')"':'')+'/>'
      +'</g>';
  }
  var up='', lo='';
  for(var i=0;i<N;i++){
    var ang=-75+i*10;
    up+=toothG(i,ang,false);
    lo+=toothG(i+N,ang,true);
  }
  document.getElementById('scArch').innerHTML=
    '<g stroke="#9FB3A8" stroke-width="1" opacity=".5">'
     +'<path d="M'+(CXX-R+7)+' '+GUMU+'A'+R+' '+R+' 0 01'+(CXX+R-7)+' '+GUMU+'"/>'
     +'<path d="M'+(CXX-R+7)+' '+(MIRROR-GUMU)+'A'+R+' '+R+' 0 00'+(CXX+R-7)+' '+(MIRROR-GUMU)+'"/>'
    +'</g>'
    +'<g>'+up+'</g>'
    +'<g transform="translate(0,'+MIRROR+') scale(1,-1)">'+lo+'</g>';
  document.getElementById('scScan').innerHTML=
    '<g id="scanG" opacity="0"><rect x="120" y="0" width="960" height="2" fill="#1E6A74"/>'
    +'<circle cx="120" cy="1" r="4" fill="#B0714A"/><circle cx="1080" cy="1" r="4" fill="#B0714A"/></g>';

  var teeth=Array.prototype.slice.call(document.querySelectorAll('#scArch .th'));
  var scanG=document.getElementById('scanG');
  var cEl=document.getElementById('scCount'), progEl=document.getElementById('actProg');
  var dusk=document.getElementById('skyDusk'), far=document.getElementById('bgFar'), near=document.getElementById('bgNear');

  document.getElementById('scFases').innerHTML=FASES.map(function(f){
    return '<div class="fase" data-a="'+f[1]+'"><span class="bx"></span><span>'+f[0]+'</span><span class="dd">acto '+f[1]+'</span></div>';
  }).join('');
  var fases=Array.prototype.slice.call(document.querySelectorAll('#scFases .fase'));

  var lastP=-1;
  function draw(p){
    if(Math.abs(p-lastP)<0.0015) return;
    lastP=p;
    /* acto 1: aparecen las piezas */
    var shown=Math.round(Math.max(0,Math.min(1,p/.2))*32);
    /* acto 2: barrido y hallazgos */
    var diag=Math.max(0,Math.min(1,(p-.2)/.2));
    /* acto 4: los hallazgos se tratan */
    var trat=Math.max(0,Math.min(1,(p-.6)/.22));
    teeth.forEach(function(g,i){
      g.setAttribute('opacity', i<shown ? '1' : '0');
      var mk=g.querySelector('.mk'), st=HALL[i];
      if(!st){ mk.setAttribute('opacity','0'); return; }
      var pos=Object.keys(HALL).indexOf(String(i))/5;
      var vis = diag > pos ? 1 : 0;
      mk.setAttribute('opacity', vis ? '1' : '0');
      if(st==='ausente'){
        mk.setAttribute('fill', trat>.5 ? '#B0714A' : 'none');
        mk.setAttribute('stroke','#B0714A'); mk.setAttribute('stroke-width','1.6');
      } else {
        mk.setAttribute('fill', trat>pos ? '#B0714A' : '#9A4B3C');
      }
      mk.setAttribute('r', trat>pos ? '5' : '7');
    });
    scanG.setAttribute('opacity', (p>.18 && p<.46) ? '1' : '0');
    scanG.style.transform='translateY('+(140+diag*520).toFixed(0)+'px)';
    var n=Math.round(Math.max(0,Math.min(1,p/.2))*32);
    cEl.textContent=(n<10?'0':'')+n;
    var act=Math.min(5,Math.floor(p*5)+1);
    fases.forEach(function(f){ f.classList.toggle('on', act>=parseInt(f.getAttribute('data-a'),10)); });
    progEl.style.width=(p*100).toFixed(1)+'%';
  }
  function drawBg(p,after){
    dusk.style.opacity=(p*p*0.72*(1-after)).toFixed(3);
    var g=(window.scrollY||0)/600;
    far.style.transform='translate3d('+(-g*30).toFixed(1)+'px,'+(g*14).toFixed(1)+'px,0)';
    near.style.transform='translate3d('+(g*48).toFixed(1)+'px,'+(g*24).toFixed(1)+'px,0)';
  }
  var ticking=false;
  function onScroll(){
    if(ticking) return; ticking=true;
    window.requestAnimationFrame(function(){
      var r=acts.getBoundingClientRect();
      var total=acts.offsetHeight-window.innerHeight;
      var p=total>0 ? (-r.top)/total : 0;
      var cl=Math.max(0,Math.min(1,p));
      var after=Math.max(0,Math.min(1,(-r.top-total)/(window.innerHeight*0.9)));
      draw(cl); drawBg(cl,after);
      ticking=false;
    });
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  draw(0); onScroll();
})();

})();
