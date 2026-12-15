const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const modal=$('#modal'),inside=$('#inside'),filters=$('#filters'),nav=$('#nav'),menu=$('#menu');
const goals=window.demoEvents=[],marketing=Object.fromEntries([...new URLSearchParams(location.search)].filter(([k])=>/^(utm_|yclid$|gclid$)/.test(k)));
function log(id,info={}){goals.push({id,...info})}
function toggleNav(on){nav.classList.toggle('open',on);menu.setAttribute('aria-expanded',on)}
menu.onclick=()=>toggleNav(!nav.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggleNav(false);menu.focus()}});
const pause=$('#pause'),track=$('.track');
pause.onclick=()=>{let on=track.classList.toggle('paused');pause.textContent=on?'▶':'Ⅱ';pause.setAttribute('aria-label',on?'Запустить ленту':'Остановить ленту')};
track.onpointerdown=()=>{if(!track.classList.contains('paused'))pause.click()};
function filter(){
 let {format,theme,place,count,price}=Object.fromEntries(new FormData(filters)),total=0;
 for(let el of all('.games article')){
 let d=el.dataset;
 el.hidden=!!((format&&format!==d.format)||(theme&&theme!==d.theme)||(place&&!d.place.split('|').includes(place))||(count&&(+count<+d.min||+count>+d.max))||(price&&+price<+d.price));
 total+=!el.hidden
 }
 $('#found').textContent=total?'Найдено программ — '+total:'Совпадений нет. Измените условия или сбросьте фильтры.'
}
filters.oninput=filter;filters.onreset=()=>setTimeout(filter);filters.onsubmit=e=>e.preventDefault();filter();
$('#close').onclick=()=>modal.close();
modal.onclose=()=>{inside.replaceChildren();modal.classList.remove('scan')};
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
const titles={cost:'Рассчитать стоимость',talk:'Обсудить мероприятие',quiz:'Подобрать программу',brief:'Бриф мероприятия',subscribe:'Подписка на рассылку'};
function openForm(button,block){
 const {action:a,item}=button.dataset,quiz=a==='quiz',full=a==='brief',sub=a==='subscribe';
 let ctx={action:a,block,blockName:button.closest('[data-block]').querySelector('h1,h2')?.innerText||block,source:button.textContent,position:item,filters:Object.fromEntries(new FormData(filters)),marketing};
 const key={services:'service',catalog:'program',prices:'tariff',promo:'offer'}[block];
 if(key)ctx[key]=item;
 const event={cost:'ns_estimate_open',brief:'ns_brief_open',quiz:'ns_quiz_start'}[a];
 if(event)log(event,{block,item});
 inside.innerHTML='<h2 id="heading">'+titles[a]+'</h2><form data-block="'+(quiz?17:full?18:16)+'">'+
 (item?'<strong>'+item+'</strong>':'')+(quiz?'<div id="step"></div><progress max="7"></progress>':'')+
 (quiz||full?$('#questions').innerHTML:sub?'<label>Электронная почта<input type="email" name="contact" required></label>':$('#quick').innerHTML+
 (a==='talk'?'<label>О чём хотите поговорить?<textarea name="wishes"></textarea></label>':'<label>Что планируете?<textarea name="wishes" placeholder="Дата, город, число гостей"></textarea></label>'))+
 (quiz?'<div class="actions"><button type="button" class="btn outline" id="prev">Назад</button><button type="button" class="btn" id="next">Далее</button><button type="button" id="skip">Пока не определились</button></div>':'')+
 '<div class="send">'+$('#submit').innerHTML+'</div></form>';
 const form=inside.querySelector('form');
 $('.send .btn').textContent=sub?'Подписаться':a==='talk'?'Связаться со мной':quiz?'Получить подборку':'Запросить смету';
 if(quiz){
 let step=0,sets=all('fieldset');
 function draw(){
 sets.forEach((f,i)=>{f.hidden=i!==step;f.disabled=i>step});
 $('#step').textContent='Шаг '+(step+1)+' из 7';$('progress').value=step+1;
 $('#prev').hidden=!step;$('#next').hidden=$('#skip').hidden=step===6;
 $('.send').hidden=step!==6;$('.send input').disabled=step!==6;
 modal.scrollTop=0;if(modal.open)sets[step].querySelector('input,select,textarea').focus({preventScroll:true})
 }
 $('#prev').onclick=()=>{step--;draw()};
 $('#next').onclick=()=>{if(!form.reportValidity())return;log('ns_quiz_step_'+(++step));draw()};
 $('#skip').onclick=()=>{sets[step].querySelectorAll('input,textarea,select').forEach(e=>e.value=e.defaultValue||e.options?.[0].value||'');$('#next').click()};
 form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&step<6){e.preventDefault();$('#next').click()}});
 draw()
 }
 if(quiz||full)form.before($(quiz?'#note17':'#note18').content.cloneNode(true));
 wire(form,ctx);modal.showModal()
}
function wire(form,context){
 const contact=form.elements.contact;
 contact.oninput=()=>contact.setCustomValidity('');
 form.onsubmit=e=>{
 e.preventDefault();
 if(form.querySelector('#next:not([hidden])')){form.querySelector('#next').click();return}
 let v=contact.value.trim();
 if(!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)||(/^\+?[\d\s()\-]+$/.test(v)&&/^\d{10,15}$/.test(v.replace(/\D/g,''))))){
 contact.setCustomValidity('Введите телефон с кодом или электронную почту');contact.reportValidity();return
 }
 if(form.inert)return;
 const payload={...context,fields:Object.fromEntries(new FormData(form))};
 const submit=form.querySelector('button.btn:not([type])'),label=submit.textContent,error=form.querySelector('[role=alert]');
 form.inert=true;submit.textContent='Проверяем…';error.textContent='';
 setTimeout(()=>{
 if(!form.isConnected)return;
 if(new URLSearchParams(location.search).has('demoError')&&!form.dataset.retry){form.inert=false;form.dataset.retry='1';submit.textContent=label;error.textContent='Тестовая ошибка. Данные сохранены в форме. Повторите попытку.';submit.focus();return}
 if(payload.action==='quiz'){log('ns_quiz_step_7');log('ns_quiz_complete')}
 const sub=payload.action==='subscribe';
 log(sub?'ns_demo_subscription':'ns_demo_success',{block:context.block,item:context.position});
 form.innerHTML='<div class="ok" tabindex="-1" role="status"><strong>✓</strong>'+(sub?'Подписка оформлена':'Заявка получена')+'<p>Тестовый режим. Данные не отправлены.</p></div>';form.inert=false;form.firstChild.focus()
 },550)
 }
}
wire($('#final'),{action:'final',block:'contact',source:'Получить предложение',marketing});
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button');if(!el)return;
 if(el!==menu)toggleNav(false);
 let block=el.closest('[data-block]')?.id||el.closest('[data-block]')?.dataset.block;
 if(el.classList.contains('zoom')){
 modal.classList.add('scan');inside.innerHTML='<h2 id="heading">'+el.querySelector('img').alt+'</h2>';inside.append(el.querySelector('img').cloneNode());modal.showModal()
 }else if(el.dataset.action){log('ns_cta',{block,action:el.dataset.action});openForm(el,block)}
 else if(el.matches('[data-download]'))log('ns_pdf');
 else if(el.tagName==='A'){
 let id=el.protocol==='tel:'?'ns_call':el.hostname==='t.me'?'ns_messenger':el.closest('.services')?'ns_service':el.closest('.games')?'ns_program':el.getAttribute('href').startsWith('https://night-street.ru/case-')?'ns_case':'';
 if(id)log(id,{block,url:el.href})
 }
});
