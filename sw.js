/* CONFIGURATION LICENCE & VENDEUR (MODIFIEZ VOTRE NUMERO ICI) */
var MON_NUMERO_MOMO = "0197000000";
var PRIX_LICENCE = "3 000 FCFA";
var JOURS_ESSAI = 7;
var CODES_VALIDES = ["22901", "20260", "88412", "55903", "99229"];

var S, V='dettes', C=null, MODE='cash', K='bc-pro-v1', CART=[], HF='all', HD='', deferredPrompt=null;

function seed(){
  var n=Date.now();
  return {
    installedAt: n,
    activated: false,
    clients:[
      {id:1,name:'Mama Félicité',phone:'0197000001',tx:[{t:n-86400000*3,k:'c',a:4500,n:'Riz, huile'}]},
      {id:2,name:'Koffi (voisin)',phone:'0197000002',tx:[{t:n-86400000,k:'c',a:2000,n:'Sucre'}]}
    ],
    products:[
      {id:1,name:'Riz 1 kg',buy:600,sell:750,qty:30,img:''},
      {id:2,name:'Huile 1 L',buy:1100,sell:1400,qty:12,img:''},
      {id:3,name:'Sachet d’eau',buy:25,sell:50,qty:4,img:''}
    ],
    sales:[],
    expenses:[],
    mon:[],
    cons:[],
    pin:'',
    lb:0
  };
}

try{S=JSON.parse(localStorage.getItem(K))}catch(e){}
if(!S) S=seed();
if(!S.installedAt){S.installedAt=Date.now();}
S.clients=S.clients||[]; S.products=S.products||[]; S.sales=S.sales||[];
S.expenses=S.expenses||[]; S.mon=S.mon||[]; S.cons=S.cons||[];
var R = S.pin ? 'vendeur' : 'patron';

function save(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){alert('Mémoire pleine ! Faites une sauvegarde et effacez les anciens historiques.')}}
function f(n){return Math.round(n).toLocaleString('fr-FR')+' F'}
function e(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function bal(c){return c.tx.reduce(function(s,x){return s+(x.k=='c'?x.a:-x.a)},0)}
function td(t){return new Date(t).toDateString()==new Date().toDateString()}
function id(){return Date.now()+Math.floor(Math.random()*999)}
function go(v){V=v;C=null;draw()}
function sheet(h){document.getElementById('o').innerHTML=h?'<div class="ov" onclick="if(event.target==this)sheet()"><div class="sh">'+h+'</div></div>':''}
function needsBackup(){return !S.lb || (Date.now()-S.lb > 7*86400000)}

/* CALCUL JOURS RESTANTS ESSAI */
function getDaysLeft(){
  if(S.activated) return 999;
  var passed = (Date.now() - S.installedAt) / 86400000;
  return Math.max(0, Math.ceil(JOURS_ESSAI - passed));
}

/* GESTION INSTALLATION MOBILE */
window.addEventListener('beforeinstallprompt', function(ev){
  ev.preventDefault();
  deferredPrompt = ev;
  draw();
});
function installApp(){
  if(deferredPrompt){
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function(){deferredPrompt=null;draw();});
  } else {
    alert('Pour installer sans internet :\n1. Touchez les 3 petits points (⋮) en haut à droite de votre navigateur.\n2. Appuyez sur "Ajouter à l’écran d’accueil" ou "Installer l’application".');
  }
}
function isStandalone(){
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

/* COMPRESSION PHOTO PRODUIT */
function handleImg(input, targetId){
  var file=input.files[0]; if(!file) return;
  var r=new FileReader();
  r.onload=function(ev){
    var img=new Image();
    img.onload=function(){
      var c=document.createElement('canvas'), max=140, w=img.width, h=img.height;
      if(w>h){if(w>max){h*=max/w;w=max}}else{if(h>max){w*=max/h;h=max}}
      c.width=w; c.height=h;
      c.getContext('2d').drawImage(img,0,0,w,h);
      document.getElementById(targetId).value=c.toDataURL('image/jpeg',0.65);
      var prev=document.getElementById(targetId+'_prev');
      if(prev){prev.src=document.getElementById(targetId).value; prev.style.display='block';}
    };
    img.src=ev.target.result;
  };
  r.readAsDataURL(file);
}

function draw(){
  var daysLeft = getDaysLeft();

  /* ECRAN DE BLOCAGE SI ESSAI TERMINE */
  if(!S.activated && daysLeft <= 0){
    document.getElementById('n').innerHTML='';
    document.getElementById('m').innerHTML=
      '<div class="lock-screen">'+
      '<div style="font-size:50px">🔒</div>'+
      '<h1 style="justify-content:center">Période d’essai terminée</h1>'+
      '<p>Vos données de boutique sont toujours enregistrées en sécurité sur ce téléphone.</p>'+
      '<div class="big"><small>Activation définitive (à vie)</small><b>'+PRIX_LICENCE+'</b></div>'+
      '<p>Envoyez <b>'+PRIX_LICENCE+'</b> par MTN MoMo / Celtiis Cash au :<br><b style="font-size:22px">'+MON_NUMERO_MOMO+'</b><br>puis entrez votre code d’activation ci-dessous :</p>'+
      '<input id="act_code" type="number" inputmode="numeric" placeholder="Entrez le code à 5 chiffres" style="text-align:center;font-size:20px;font-weight:800">'+
      '<button class="full" onclick="checkActivation()">✓ Débloquer mon application</button>'+
      '<button class="alt full" style="margin-top:16px" onclick="backup()">💾 Sauvegarder mes données avant</button>'+
      '</div>';
    return;
  }

  if(R=='vendeur' && V=='bilan') V='vente';
  var h='', totDettes=S.clients.reduce(function(s,c){return s+Math.max(0,bal(c))},0);
  var roleBadge='<span class="role-pill">'+(R=='patron'?'👑 Patron':'👤 Vendeur')+'</span>';

  /* BANNIERE INSTALLATION SI PAS ENCORE EN MODE APPLICATION */
  if(!isStandalone() && V=='dettes' && !C){
    h+='<div class="inst-box">📲 Mettez Boutik Pro sur votre écran d’accueil pour l’ouvrir sans forfait internet !<button class="full" style="background:#14231a;color:#fff;margin-top:8px" onclick="installApp()">Installer sur mon téléphone</button></div>';
  }

  /* 1. ONGLET DETTES */
  if(V=='dettes' && !C){
    h+='<h1>Dettes '+roleBadge+'</h1>';
    h+='<div class="big"><small>Total dettes à récupérer</small><b>'+f(totDettes)+'</b></div>';
    h+='<button class="full" onclick="fClient()">+ Nouveau client</button>';
    h+='<div class="acts"><button class="alt" onclick="go(\'mon\')">Monnaie due ('+S.mon.length+')</button><button class="alt" onclick="go(\'cons\')">Consignes ('+S.cons.length+')</button></div>';
    S.clients.slice().sort(function(a,b){return bal(b)-bal(a)}).forEach(function(c){
      var b=bal(c);
      h+='<button class="row" onclick="C='+c.id+';draw()"><span>'+e(c.name)+'<small>'+e(c.phone||'Sans numéro')+'</small></span><span class="amt '+(b>0?'neg':'')+'">'+f(b)+'</span></button>';
    });
    if(!S.clients.length) h+='<p class="ex">Ajoutez votre premier client pour noter ses crédits.</p>';
  }
  else if(V=='dettes' && C){
    var c=S.clients.filter(function(x){return x.id==C})[0];
    if(!c){C=null;draw();return;}
    var b=bal(c), p=(c.phone||'').replace(/\D/g,'');
    if(p && p.length==8) p='22901'+p; else if(p && p.indexOf('229')!=0) p='229'+p;
    var msg=encodeURIComponent('Bonjour '+c.name+', sauf erreur de ma part, il reste '+f(b)+' à régler à la boutique. Merci !');
    h+='<button class="back" onclick="C=null;draw()">‹ Retour aux clients</button>';
    h+='<h1>'+e(c.name)+'</h1>';
    h+='<div class="big"><small>Reste à payer</small><b>'+f(b)+'</b></div>';
    h+='<div class="acts"><button onclick="fTx('+c.id+',\'c\')">+ Il prend à crédit</button><button class="alt" onclick="fTx('+c.id+',\'p\')">✓ Il paie</button></div>';
    if(b>0 && p) h+='<a class="btn wa full" target="_blank" rel="noopener" href="https://wa.me+'">📲 Rappel par WhatsApp</a>';
    if(R=='patron') h+='<button class="alt full" style="border-color:var(--rd);color:var(--rd)" onclick="delC('+c.id+')">Supprimer ce client</button>';
    h+='<h2>Historique</h2>';
    c.tx.slice().reverse().forEach(function(x){
      h+='<div class="row"><span>'+(x.k=='c'?'Crédit':'Paiement '+(x.r?'('+x.r+')':''))+(x.n?' · '+e(x.n):'')+'<small>'+new Date(x.t).toLocaleDateString('fr-FR')+'</small></span><span class="amt '+(x.k=='c'?'neg':'pos')+'">'+(x.k=='c'?'+':'−')+f(x.a)+'</span></div>';
    });
  }

  /* 2. ONGLET VENDRE */
  else if(V=='vente'){
    h+='<h1>Vendre '+roleBadge+'</h1>';
    if(!S.products.length){
      h+='<p>Votre stock est vide. Ajoutez d’abord des produits dans l’onglet Stock.</p>';
    } else {
      h+='<label>Choisir un produit</label><select id="sp" onchange="pr()">'+S.products.map(function(p){
        return '<option value="'+p.id+'">'+e(p.name)+' ('+p.qty+' disp.) · '+f(p.sell)+'</option>';
      }).join('')+'</select>';
      h+='<div class="acts" style="margin:0"><div><label>Prix unitaire (F)</label><input id="spx" type="number" inputmode="numeric" value="'+S.products[0].sell+'"></div><div><label>Quantité</label><input id="sq" type="number" inputmode="numeric" min="1" value="1"></div></div>';
      h+='<button class="alt full" onclick="addCart()">+ Ajouter au panier</button>';

      var cartTotal = CART.reduce(function(s,i){return s+(i.px*i.q)},0);
      if(CART.length > 0){
        h+='<div class="cart-box"><b>🛒 Panier ('+CART.length+' article'+(CART.length>1?'s':'')+')</b><div style="margin:8px 0">';
        CART.forEach(function(item,idx){
          h+='<div class="cart-item"><span>'+item.q+' × '+e(item.name)+'</span><span><b>'+f(item.px*item.q)+'</b> <span style="color:var(--rd);cursor:pointer;margin-left:8px" onclick="rmCart('+idx+')">✕</span></span></div>';
        });
        h+='</div><div style="display:flex;justify-content:space-between;font-size:18px;font-weight:800;margin-top:8px"><span>TOTAL À PAYER :</span><span>'+f(cartTotal)+'</span></div></div>';
      }

      h+='<label style="margin-top:10px;display:block">Mode de paiement</label>';
      h+='<div class="tog" style="grid-template-columns:1fr 1fr 1fr">';
      h+='<button class="'+(MODE=='cash'?'on':'')+'" onclick="MODE=\'cash\';draw()">💵 Espèces</button>';
      h+='<button class="'+(MODE=='momo'?'on':'')+'" onclick="MODE=\'momo\';draw()">📱 MoMo</button>';
      h+='<button class="'+(MODE=='credit'?'on':'')+'" onclick="MODE=\'credit\';draw()">📒 À crédit</button></div>';

      if(MODE=='momo') h+='<label>Réseau Mobile Money</label><select id="sn"><option>MTN MoMo</option><option>Moov Money</option><option>Celtiis Cash</option></select>';
