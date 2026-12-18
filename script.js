/*ENGINE*/
var NAMES=['asin','acos','atan','sin','cos','tan','ln','log'];
function tokenize(s){return s.match(/\d*\.?\d+|asin|acos|atan|sin|cos|tan|ln|log|π|e|[+−×÷^%!√()]/g)||[];}
function evaluate(s,deg){
  var t=tokenize(s),i=0,K=Math.PI/180;
  function err(m){throw new Error(m);}
  function isStart(x){return x!==undefined&&(/^[\d.]/.test(x)||x==='π'||x==='e'||x==='('||x==='√'||NAMES.indexOf(x)>-1);}
  function fact(n){if(n<0||n!==Math.floor(n))err('domain');if(n>170)err('big');var r=1;for(var k=2;k<=n;k++)r*=k;return r;}
  function call(f,x){
    var a;
    switch(f){
      case 'sin':return Math.sin(deg?x*K:x);
      case 'cos':return Math.cos(deg?x*K:x);
      case 'tan':a=deg?x*K:x;if(Math.abs(Math.cos(a))<1e-12)err('undef');return Math.tan(a);
      case 'asin':if(Math.abs(x)>1)err('domain');a=Math.asin(x);return deg?a/K:a;
      case 'acos':if(Math.abs(x)>1)err('domain');a=Math.acos(x);return deg?a/K:a;
      case 'atan':a=Math.atan(x);return deg?a/K:a;
      case 'ln':if(x<=0)err('domain');return Math.log(x);
      case 'log':if(x<=0)err('domain');return Math.log10(x);
      case '√':if(x<0)err('domain');return Math.sqrt(x);
    }
  }
  function primary(){
    var tok=t[i];
    if(tok===undefined)err('bad');
    if(/^[\d.]/.test(tok)){i++;return parseFloat(tok);}
    if(tok==='π'){i++;return Math.PI;}
    if(tok==='e'){i++;return Math.E;}
    if(tok==='('){i++;var v=expr();if(t[i]!==')')err('bad');i++;return v;}
    if(tok==='√'||NAMES.indexOf(tok)>-1){
      i++;var x;
      if(tok==='√'&&t[i]!=='('){x=postfix();}
      else{if(t[i]!=='(')err('bad');i++;x=expr();if(t[i]!==')')err('bad');i++;}
      return call(tok,x);
    }
    err('bad');
  }
  function postfix(){
    var v=primary();
    while(t[i]==='!'||t[i]==='%'){if(t[i]==='!')v=fact(v);else v/=100;i++;}
    return v;
  }
  function power(){
    var b=postfix();
    if(t[i]==='^'){i++;var e=unary(),r=Math.pow(b,e);if(isNaN(r))err('domain');return r;}
    return b;
  }
  function unary(){
    if(t[i]==='−'){i++;return -unary();}
    if(t[i]==='+'){i++;return unary();}
    return power();
  }
  function term(){
    var v=unary();
    for(;;){
      if(t[i]==='×'||t[i]==='÷'){var op=t[i++],r=unary();if(op==='÷'){if(r===0)err('div0');v/=r;}else v*=r;}
      else if(isStart(t[i])){v*=unary();}
      else break;
    }
    return v;
  }
  function expr(){
    var v=term();
    while(t[i]==='+'||t[i]==='−'){var op=t[i++],r=term();v=op==='+'?v+r:v-r;}
    return v;
  }
  var v=expr();
  if(i<t.length)err('bad');
  return v;
}
function fmt(v){
  if(!isFinite(v)||Math.abs(v)>=1e21)throw new Error('big');
  var r=parseFloat(v.toPrecision(12));
  if(Math.abs(r)<1e-12)return '0';
  var s=Math.abs(r)<1e-6?r.toFixed(12).replace(/0+$/,''):String(r);
  return s.replace('-','−');
}
/*END*/

(function(){
  if(typeof document==='undefined')return;
  var $=function(id){return document.getElementById(id)};
  var exprEl=$('expr'),resEl=$('res'),hist=$('hist'),hlist=$('hlist'),calc=document.querySelector('.calc');
  var expr='',topText='',justEval=false,history=[],sci=false,deg=true;
  try{history=JSON.parse(localStorage.getItem('calc-history')||'[]');}catch(e){history=[];}
  function save(){try{localStorage.setItem('calc-history',JSON.stringify(history.slice(0,30)));}catch(e){}}
  function isOp(c){return '+−×÷^'.indexOf(c)>-1;}
  var VAL=/[\d.πe)!%]$/;
  function close(s){
    var s2=s.replace(/[+−×÷^]+$/,''),o=(s2.match(/\(/g)||[]).length,c=(s2.match(/\)/g)||[]).length;
    return o>c?s2+Array(o-c+1).join(')'):s2;
  }
  var MSG={div0:'Can’t divide by zero',domain:'Invalid input',undef:'Undefined',big:'Number too large'};

  function render(){
    var cleaned=close(expr),live='0',cls='';
    exprEl.textContent=justEval?topText:expr;
    if(justEval){live=expr;}
    else if(/[^\d.]/.test(cleaned.replace(/^−/,''))){
      try{live=fmt(evaluate(cleaned,deg));cls='pre';}
      catch(e){live=MSG[e.message]||'…';cls=MSG[e.message]?'err':'pre';}
    }else live=cleaned||'0';
    resEl.textContent=live;resEl.className=cls;
    resEl.style.fontSize=cls==='err'?'':(live.length>14?'24px':live.length>10?'32px':'');
  }
  function renderHist(){
    hlist.innerHTML='';
    if(!history.length){var li=document.createElement('li');li.className='none';li.textContent='No calculations yet';hlist.appendChild(li);return;}
    history.forEach(function(h){
      var li=document.createElement('li'),s=document.createElement('small'),b=document.createElement('b');
      s.textContent=h.e+' =';b.textContent=h.r;li.append(s,b);
      li.onclick=function(){expr=h.r;justEval=false;topText='';render();};
      hlist.appendChild(li);
    });
  }
  function equals(){
    var cleaned=close(expr);
    if(!cleaned||justEval)return;
    try{
      var r=fmt(evaluate(cleaned,deg));
      history.unshift({e:cleaned,r:r});history=history.slice(0,30);save();renderHist();
      topText=cleaned+' =';expr=r;justEval=true;
    }catch(e){}
    render();
  }
  function negate(){
    var j=expr.length;
    while(j>0&&/[\d.%]/.test(expr[j-1]))j--;
    if(j===expr.length)return;
    var prev=expr[j-1],pp=expr[j-2];
    if(prev==='−'&&(j-1===0||isOp(pp)||pp==='('))expr=expr.slice(0,j-1)+expr.slice(j);
    else if(prev==='−')expr=expr.slice(0,j-1)+'+'+expr.slice(j);
    else if(prev==='+')expr=expr.slice(0,j-1)+'−'+expr.slice(j);
    else expr=expr.slice(0,j)+'−'+expr.slice(j);
  }
  var FN={sin:'sin(',cos:'cos(',tan:'tan(',asin:'asin(',acos:'acos(',atan:'atan(',ln:'ln(',log:'log(','√':'√('};
  function fresh(){if(justEval){expr='';justEval=false;}}
  function press(k){
    if(k==='='){equals();return;}
    if(k==='clear'){expr='';justEval=false;topText='';render();return;}
    if(k==='back'){justEval=false;expr=expr.replace(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|ln\(|log\(|√\(|.)$/,'');render();return;}
    if(k==='deg'){deg=!deg;$('degbtn').textContent=deg?'DEG':'RAD';render();return;}
    if(/^[0-9]$/.test(k)){
      fresh();
      if(/(^|[+−×÷^(])0$/.test(expr))expr=expr.slice(0,-1);
      expr+=k;
    }else if(k==='.'){
      fresh();
      var ln=expr.match(/[\d.]*$/)[0];if(ln.indexOf('.')>-1)return;
      if(ln==='')expr+='0';
      expr+='.';
    }else if(isOp(k)||k==='pow'){
      if(k==='pow')k='^';
      justEval=false;
      if(/\($/.test(expr)){if(k==='−')expr+=k;}
      else{
        var m=expr.match(/[+−×÷^]+$/);
        if(m){
          var tail=m[0];
          if(k==='−'&&/[×÷^]$/.test(tail)&&tail.length===1)expr+=k;
          else{expr=expr.slice(0,-tail.length);if(expr===''){if(k==='−')expr='−';}else expr+=k;}
        }else if(expr===''){if(k==='−')expr='−';}
        else expr+=k;
      }
    }else if(k==='%'||k==='fact'){
      justEval=false;
      if(VAL.test(expr))expr+=(k==='%'?'%':'!');
    }else if(k==='neg'){
      justEval=false;negate();
    }else if(FN[k]){
      fresh();expr+=FN[k];
    }else if(k==='π'||k==='e'){
      fresh();expr+=k;
    }else if(k==='('){
      fresh();expr+='(';
    }else if(k===')'){
      var o=(expr.match(/\(/g)||[]).length,c=(expr.match(/\)/g)||[]).length;
      if(!justEval&&o>c&&VAL.test(expr))expr+=')';
    }else if(k==='sq'){
      justEval=false;if(VAL.test(expr))expr+='^2';
    }else if(k==='inv'){
      var cl=close(expr);if(cl){expr='1÷('+cl+')';justEval=false;}
    }else if(k==='exp'){
      fresh();expr+='e^(';
    }else if(k==='10x'){
      fresh();if(/[\d.]$/.test(expr))expr+='×';expr+='10^(';
    }
    render();
  }
  calc.addEventListener('click',function(e){var b=e.target.closest('.k');if(b)press(b.dataset.k);});
  calc.addEventListener('pointermove',function(e){var b=e.target.closest('.k');if(!b)return;var r=b.getBoundingClientRect();b.style.setProperty('--mx',(e.clientX-r.left)+'px');b.style.setProperty('--my',(e.clientY-r.top)+'px');});
  /* keyboard */
  var map={'*':'×','/':'÷','-':'−','Enter':'=','=':'=','Backspace':'back','Escape':'clear','Delete':'clear','%':'%','x':'×','X':'×'};
  var skeys={'(':'(',')':')','^':'pow','!':'fact','p':'π','e':'e','s':'sin','c':'cos','t':'tan','l':'ln','g':'log','r':'√'};
  var BASE=/^([0-9.+−×÷%=]|back|clear)$/,SCI=/^(\(|\)|pow|fact|π|e|sin|cos|tan|ln|log|√)$/;
  addEventListener('keydown',function(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    var k=map[e.key];
    if(!k&&sci&&skeys[e.key])k=skeys[e.key];
    if(!k)k=e.key;
    if(!(BASE.test(k)||(sci&&SCI.test(k))))return;
    if(e.key==='Enter'&&e.target.closest&&e.target.closest('button'))return;
    e.preventDefault();
    var btn=document.querySelector('.k[data-k="'+k+'"]');
    if(btn){btn.classList.add('down');setTimeout(function(){btn.classList.remove('down');},120);}
    press(k);
  });
  /* mode and history */
  var mt=$('mtoggle'),ht=$('htoggle');
  mt.onclick=function(){sci=!sci;calc.classList.toggle('sci',sci);mt.textContent=sci?'Standard':'Scientific';mt.setAttribute('aria-pressed',sci);};
  function showHist(on){hist.classList.toggle('hide',!on);ht.setAttribute('aria-expanded',on);}
  showHist(innerWidth>=760);
  ht.onclick=function(){showHist(hist.classList.contains('hide'));};
  $('hclear').onclick=function(){history=[];save();renderHist();};
  renderHist();render();
})();
if(typeof module!=='undefined')module.exports={evaluate:evaluate,fmt:fmt};
