const assets=[], loaded=new Map()
function registerMedia(items){
  for(const [id,[type,data]] of Object.entries(items)){
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
    assets[id]=URL.createObjectURL(new Blob([bytes],{type}))
  }
}
function failure(err){
  console.error(err)
  document.getElementById('bar').textContent='Не удалось загрузить страницу. Проверьте подключение и обновите вкладку.'
}
function loadAssets(name){
  if(!loaded.has(name)) loaded.set(name,new Promise((resolve,reject)=>{
    const el=document.createElement('script')
    el.src='./assets/'+name+'.js'
    el.onload=()=>{el.remove(); resolve()}
    el.onerror=()=>{loaded.delete(name);reject(Error(name))}
    document.head.append(el)
  }))
  return loaded.get(name)
}
;(async()=>{
const db=await new Response(new Blob([Uint8Array.from(atob(pageData),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
let navigationId=0
async function navigate(){
  let current=++navigationId
  const [type,num]=location.hash.slice(1).split('/')
  const key=type==='product'?pagekeys[+num]||'product':type==='catalog'?catkeys[+num]||'catalog':'home'
  const needCatalog=type==='catalog'||type==='buy'
  const files=new Set([...deps[key],...(needCatalog?deps.catalog:[])])
  document.body.style.cursor='progress'
  try{
    await Promise.all([...files].map(loadAssets))
    if(current!==navigationId)return
    if(needCatalog&&!pics[100]) initPictures()
    route()
  }catch(e){if(current===navigationId)failure(e)}
  finally{if(current===navigationId)document.body.style.cursor=''}
}



const $=s=>document.querySelector(s),site='https://daigo.ru/',sheet='https://docs.google.com/spreadsheets/d/1x92h5yQstabShL4yIbHkha0_6gATbVo-nRfbqEZj_zU/edit#gid=0&range=A',pages={global:'Шапка и подвал',home:'Главная',catalog:'Каталог',product:'Карточка товара',buy:'Где купить'},paths={arrow:'M5 12h14m-6-6 6 6-6 6',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',cart:'M2 3h3l3 13h11l3-10H6 M10 20a1 1 0 1 0 0 .1 M18 20a1 1 0 1 0 0 .1',phone:'M6 3H4Q1 4 4 11Q8 20 18 21Q21 21 21 17L16 14L13 16Q9 14 8 10L10 8L7 3Z',box:'M2 7l10-5 10 5v11l-10 5-10-5Z M2 7l10 5 10-5M12 12v11M7 5l10 5',user:'M12 3a4 4 0 1 0 .1 0 M3 21v-2a9 6 0 0 1 18 0v2Z',check:'M4 13l5 5L21 5',list:'M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1',info:'M12 2a10 10 0 1 0 .01 0M12 11v6M12 7v.5',telegram:'M2 10L22 3l-4 18-7-6-4 3v-5l10-6-8 7',pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0q0 5-8 13M12 6a3 3 0 1 0 .1 0'}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`,ext=(href,t,cl='')=>`<a target="_blank" rel="noopener" class="${cl}" href="${href.startsWith('http')?href:site+href}">${t}</a>`,btn=(t,act,cl='btn')=>`<button class="${cl}" data-do="${act}">${t}</button>`,link=(to,t,cl='')=>`<a href="#${to}" class="${cl}">${t}</a>`,img=(i,alt='',cl='')=>`<img class="${cl}" src="${pics[i]}" alt="${alt}">`,rub=v=>v.toLocaleString('ru-RU')+' ₽',products=[
['Daigo 5 мл',31,14900,'30 саше по 5 мл','Малый объём саше','metabiotik-daigo'],
['Daigo 10 мл',22,27900,'30 саше по 10 мл','Вдвое больше объём одного саше','metabiotik-daigo-10ml'],
['Daigo Lux',20,109700,'Формат на 90 дней','Дополнительный этап ферментации','lux-daigo-metabiotik'],
['Daigo Lotion',19,9900,'Лосьон для лица и тела','Один лосьон для двух зон ухода','daigo-lotion'],
['Шампунь Daigo',23,18600,'Уход за волосами','Для волос и кожи головы','daigo-shampoo'],
['Daigo Dent',26,3700,'Зубная паста','Для ежедневного ухода','zubnaya-pasta-daigo-dent'],
['Daigo Jointic',24,22500,'Формат на 30 дней','Месячный запас в одной упаковке','daigo-jointic'],
['Daigo Dermic',25,22500,'Формат на 30 дней','Месячный запас в одной упаковке','daigo-dermic']
],cats=['Весь каталог','Кишечник и иммунитет','Кожа и волосы','Зубы и дёсны','Кости и мышцы','Мозг и нервная система'],lists=[[0,1,2,3,4,5,6,7],[0,1,2],[3,4,7],[5],[6],[0,1,2]],types=['Все виды','Метабиотики','Другие БАДы','Уход'],sets=[lists[0],[0,1,2],[6,7],[3,4,5]]
let all=false,page='home',id=0,cat=0,kind=0,slide=0,pack=0,cart=[],city=0,timer
const modal=$('dialog'),show=(title,body,wide=false)=>{modal.className=wide?'wide':'';modal.innerHTML=`<div class="between top"><h2>${title}</h2><button aria-label="Закрыть" data-do="close">×</button></div><div class="stack">${body}</div>`;if(!modal.open)modal.showModal();modal.scrollTop=0},toast=t=>{clearTimeout(timer);$('#toast').textContent=t;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,2800)},opt=t=>all?t:'',factor=([n,t,b,r,k])=>`<div class="factor ${r?'':'opt'}">${ext(sheet+n+':Q'+n,`<small>${pages[k]} · ${r?'Рекомендовано':'По желанию'} · № ${n} ↗</small>`)}<b>${t}</b><p>${b}</p>${btn('Показать на сайте →','jump:'+n,'small link')}</div>`,explain=()=>{let a=KF.filter(x=>(x[4]=='global'||x[4]==page)&&(all||x[3])&&!(page=='product'&&((id>1&&x[0]==131)||(id>2&&[206,207,210].includes(x[0])||id>=8&&x[0]==141))));return `<details class="explain"><summary>${icon('info')}Что добавлено на странице <span class="num">${a.length} КФ</span></summary><div class="factors">${a.sort((x,y)=>(x[4]=='global')-(y[4]=='global')).map(factor).join('')}</div></details>`}
function header(){
let n=cart.reduce((s,c)=>s+c.qty,0)
return `<div class="tool"><div class="wrap between"><b>Прототип Daigo</b><div class="modes" role="group" aria-label="Режим прототипа">${[false,true].map(x=>`<button class="mode" data-do="mode:${+x}" aria-pressed="${all==x}">${all==x?icon('check'):''}${x?'Показать все КФ':'Показать только рекомендованные КФ'}</button>`).join('')}</div>${btn('Все 36 факторов ↗','list','link')}</div></div>
<div class="promo">5% СКИДКА НА ПЕРВЫЙ ЗАКАЗ ${btn('ПРИМЕНИТЬ WELCOME5','promo','')}</div>
<header class="wrap"><div class="between head"><div class="row">${link('home',img('logo','Daigo')+'<small>С 1914 г. заботимся о вашем здоровье</small>','brand')}${link('catalog',icon('grid')+'Каталог','btn')}</div><div class="row">${opt(btn(icon('telegram')+'<span> Telegram</span>','chat','extra link'))}<a class="phone" aria-label="Позвонить" href="tel:${all?'+78005552043':'+74994723125'}">${icon('phone')} <span>${all?'8 (800) 555-20-43':'8 (499) 472-31-25'}</span></a>${btn(icon('box')+'Заказы','orders','icon hide')}${btn(icon('cart')+'Корзина'+(n?' · '+n:''),'cart','icon')}${btn(icon('user')+'Профиль','profile','icon hide')}</div></div>
<nav>${ext('akcii','↗ Акции')}${link('home','Главная')}${link('product','Daigo 5 мл')}${link('buy','Где купить','link')}${ext('about','О нас')}${ext('articles','Статьи')}${ext('researches','Исследования')}${ext('otzyvy','Отзывы')}${ext('faq','Частые вопросы')}${ext('contacts','Контакты')}</nav>${opt('<a class="mobilePhone" href="tel:+78005552043">8 (800) 555-20-43</a>')}</header>`}
function card(i){let listing=page=="catalog";let [t,p,v,d,h]=products[i];return `<article class="card">${link('product/'+i,img(p,t,'pic')+`<h3>${t}</h3>`)}<span class="muted">${d}</span>${listing?opt(`<p class="link">${h}</p>`):""}<div class="between"><strong>${rub(v)}</strong>${btn('В корзину','add:'+i)}</div>${listing?opt(link('buy/'+i,'Купить у продавца ↗','link')):''}</article>`}
const grid=arr=>`<div class="grid">${arr.map(card).join('')}</div>`,crumb=t=>`<div class="crumb">${link('home','Главная')}　/　${t}</div>`
function packs(i){return i==0?[[1,14900],[3,42000],[9,122031],[18,236016],[36,455940]]:i==1?[[1,27900],[3,78900],[6,153000]]:[[1,products[i][2]]]}
function buy(){let name=products[id][0];return crumb('Где купить')+`<h1>Где купить Daigo</h1><div class="panel tint space between"><div class="row">${img(products[id][1],name,'mini')}<div><small>Официальный магазин</small><h3>${name}</h3><p>${rub(products[id][2])}</p></div></div><div class="row flow">${link('product/'+id,'К товару →','link')}${btn('В корзину','add:'+id)}</div></div>
<div class="section"><h2>Аптечные сети</h2>${opt(`<div class="row flow chips">${['Москва','Санкт-Петербург','Самара'].map((x,i)=>btn(x,'city:'+i,'chip '+(city==i?'active':''))).join('')}</div><p>Пример подбора по городу. Уточните адрес и наличие выбранной упаковки у продавца.</p>`)}
<div class="two space">${[['Аптеки 36,6','https://366.ru/search/?text=daigo'],['Планета Здоровья','https://planetazdorovo.ru/']].filter((x,i)=>!all||!city||i==1).map(([t,url])=>`<div class="panel stack"><h3>${t}</h3><p>${all?['Москва','Санкт-Петербург','Самара'][city]+' · ':''}${name}</p>${ext(url,'Проверить у продавца ↗','link')}${opt(ext('https://yandex.ru/maps/?text='+encodeURIComponent(['Москва','Санкт-Петербург','Самара'][city]+' '+t),'Найти точки на карте ↗','link'))}</div>`).join('')}</div></div>
${opt(`<section class="section"><h2>Маркетплейсы</h2><p>Поиск по названию товара. Перед заказом проверьте продавца.</p><div class="row flow space">${ext('https://www.ozon.ru/search/?text='+encodeURIComponent(name),'Ozon ↗','btn light')}${ext('https://market.yandex.ru/search?text='+encodeURIComponent(name),'Яндекс Маркет ↗','btn light')}</div></section>`)}`}


let activeKey='',category=0,more=false,filter=new Set(),promoClosed=false,cookieClosed=false

const pagekeys=['product','ten','lux','lotion','shampoo','dent','joint','derm','tamotsu','omega','ritual','reserve',...Array.from({length:13},(_,i)=>'item'+i)],catkeys=['catalog','gut','skin','teeth','bone','brain'],q=(s,e=document)=>[...e.querySelectorAll(s)],blobify=s=>s.replace(/res:(\d+)/g,(m,i)=>assets[i])
let slugs=pagekeys.map(k=>db.routes[k].split('/').pop()),indexOf=a=>slugs.indexOf(a?.getAttribute('href')?.split('/').pop()),jump=n=>`data-k="${n}"`,wrap=(s,cl='',extra=false)=>`<div class="kf ${cl}" ${extra?'data-extra':''}>${s}</div>`,put=(el,where,s,cl='',extra=false)=>el?.insertAdjacentHTML(where,wrap(s,cl,extra)),bar=()=>{$('#bar').innerHTML=header().split('<div class="promo">')[0];document.body.classList.toggle('expanded',all)}
const orig=(slug)=>db.details[slug]||{}
for(let n=8;n<slugs.length;n++){let d=orig(slugs[n]);products[n]=[d.name||slugs[n],100+n,d.price,'','',''+slugs[n]]}
function initPictures(){let catalogDoc=new DOMParser().parseFromString(blobify(db.pages.catalog.body),'text/html')
for(let a of q('article>a[href]',catalogDoc)){let i=indexOf(a);if(i<0)continue;let im=a.parentNode.querySelector('img');if(im)pics[100+i]=im.src}
}
const nativeToLocal=Object.fromEntries([...pagekeys.map((k,i)=>['/'+db.routes[k],'product/'+i]),...catkeys.map((k,i)=>['/'+db.routes[k],'catalog/'+i]),['/','home']])
function enhance(){
let main=$('main'),foot=$('footer>div'),nav=$('header nav'),root=$('#root')
for(let a of q('a[href]',root)){let href=a.getAttribute('href');if(href=='/cart'){a.href='#cart';a.dataset.do='cart'}else if(nativeToLocal[href])a.href='#'+nativeToLocal[href];else if(!href.startsWith('#')&&!href.startsWith('tel:')&&!href.startsWith('mailto:')){a.href=new URL(href,site).href;a.target='_blank';a.rel='noopener'}}
if(promoClosed)$('.head-informer-slot')?.remove()
if(cookieClosed)$('section[aria-label^="Согласие"]')?.remove()
nav.querySelector('ul > li')?.insertAdjacentHTML('afterend','<li class="transition duration-300 hover:text-primary"><a href="#buy" data-k="181">Где купить</a></li>')
let phone=$('header a[href^="tel"]');if(phone){phone.dataset.k=8;phone.insertAdjacentHTML('beforeend','<small data-extra class="phone-info">Бесплатно по России</small>')}
phone?.insertAdjacentHTML('afterend',`<a data-extra data-k="16" class="kf-telegram" href="https://t.me/daigoru" target="_blank" rel="noopener" aria-label="Daigo в Telegram" title="Daigo в Telegram"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="13" fill="#249edc"/><path fill="white" d="M5 12.4 19.5 6.8Q20.7 6.4 20.4 7.9L18 19.1Q17.8 20.1 16.8 19.5L11.8 15.8Q11.1 15.2 11.9 14.5L17.1 9.7Q17.6 9.2 16.9 9.5L9.6 14.2Q9 14.6 8.3 14.4L5 13.4Q3.8 13 5 12.4Z"/></svg><span>Telegram</span></a>`)
put(main,'afterbegin',explain(),'pad explain-box')
put(foot.lastElementChild,'beforebegin',`<div class="row flow foot" data-extra><a ${jump(35)} href="tel:+74994723125">8 (499) 472-31-25</a><a ${jump(37)} href="tel:+78005552043">8 (800) 555-20-43</a><span ${jump(32)}>Пн–пт · 9:00–18:00 МСК</span><a ${jump(57)} href="#catalog">Каталог</a><span ${jump(59)}>${btn('Инструкции','docs','')}</span><span ${jump(39)}>${btn('Одноклассники ↗','social:0','')}</span><span ${jump(44)}>${btn('YouTube ↗','social:1','')}</span></div><div ${jump(50)} style="margin:18px 0">© 2026 ООО «МЕТАБИОТИК»</div><small>Демонстрационная версия. Заказы и заявки не отправляются. Наличие и региональные предложения приведены для примера.</small>`)
if(page=='home'){
let sections=q('main>div:not(.kf)>div>section'),direction=sections[1]
put(direction,'afterend',`<div class="panel tint between" ${jump(68)}><div><h3>Какой формат вам подходит?</h3><p>Два вопроса о формате и бюджете.</p></div>${btn('Подобрать продукт →','quiz')}</div>`,'',true)
let rev=new DOMParser().parseFromString(db.pages.product.body,'text/html')
let reviews=q('#reviews article p[data-review-id]',rev).filter(x=>x.textContent.trim().length>65&&!/Lux|Люкс/i.test(x.textContent)).slice(0,2)
put($('main>div:last-child'),'beforebegin',`<section ${jump(75)}><div class="between"><h2>Отзывы покупателей</h2>${ext('otzyvy','Все отзывы ↗','link')}</div><div class="two">${reviews.map(e=>`<div class="panel review"><p>«${e.textContent.trim().slice(0,155).replace(/\\S+$/,'')}…»</p>${link('product','Отзывы о линейке Daigo →','link')}</div>`).join('')}</div></section><div class="section panel tint between" ${jump(86)}><div><h3>Поможем с выбором</h3><p>Специалист расскажет о форматах и условиях заказа.</p></div><span ${jump(76)}>${btn('Заказать консультацию','call')}</span></div>`,'pad',true)
}
if(page=='catalog'){catalogExtras();let clear=$('.catalog-filters__clear');if(clear)clear.disabled=false}
if(page=='product')productExtras()
if(page=='buy'){
let box=main.lastElementChild;box.innerHTML=wrap(buy(),'pad')
let chips=box.querySelector('.chips'),market=box.querySelector('section.section');if(chips)chips.dataset.k=183;if(market)market.dataset.k=216
}
for(let s of q('.swiper')){let start=0;s.addEventListener('touchstart',e=>start=e.touches[0].clientX,{passive:true});s.addEventListener('touchend',e=>{let dx=start-e.changedTouches[0].clientX;if(Math.abs(dx)>50)moveSlide(s,(+s.dataset.pos||0)+Math.sign(dx))},{passive:true})}
}
function moveSlide(s,i){if(!s)return;let a=q('.swiper-slide',s),w=s.querySelector('.swiper-wrapper');if(!a.length)return;i=(i+a.length)%a.length;s.dataset.pos=i;w.style.transform='translate3d(-'+Math.min(a[i].offsetLeft,Math.max(0,w.scrollWidth-s.clientWidth))+'px,0,0)';a.forEach((v,n)=>v.classList.toggle('swiper-slide-active',n==i));q('button[aria-label*="слайду"]',s.parentNode).forEach(b=>b.style.opacity=b.getAttribute('aria-label').endsWith(i+1)?1:.5)}

const features=[
'30 отдельных саше по 5 мл. Компактный формат для поездок.',
'30 саше по 10 мл. В одном саше вдвое больше жидкости, чем в версии 5 мл.',
'Дополнительный этап ферментации. Упаковка на 90 дней.',
'Один лосьон для лица и тела. Флакон 200 мл.',
'Шампунь для ухода за волосами и кожей головы.',
'Зубная паста для ежедневного ухода за полостью рта.',
'Капсулы с пептидом хлореллы. Упаковка на 30 дней.',
'Капсулы для ухода за кожей изнутри. Упаковка на 30 дней.',
'Плазмалогены из морского гребешка в капсулах.',
'Жир печени трески. В упаковке 60 капсул.',
'Шампунь и две упаковки зубной пасты в одном наборе.',
'Tamotsu и Omega-3 в одном комплекте.',
'Lux, Dermic и Shampoo Lux в наборе на 90 дней.',
'Две упаковки Daigo 10 мл и Jointic в одном наборе.',
'Две упаковки Daigo 10 мл и Dermic в одном наборе.',
'Daigo Lux и Tamotsu в одном комплекте.',
'Напиток в банках по 330 мл. Можно выбрать объём заказа.',
'Отдельная линейка для домашних животных.',
'Комплект продуктов Daigo на полгода.',
'Несколько линеек Daigo в одном комплекте.',
...[10000,20000,50000,100000].map(v=>'Электронный подарок на '+rub(v)+' для покупки любого товара на сайте.'),
'Подарочный комплект в чемодане из массива дуба.'
]
const groups=['Все виды','Метабиотики','Другие БАДы','Уход','Наборы','Сертификаты','Напитки','Для питомцев']
function group(i){return i<3?1:i<6?3:i<10?2:i==16?6:i==17?7:i>=20&&i<=23?5:4}
function displayBenefits(ids){
let panel=$('[data-k="88"]'),desc=$('[data-k="91"]')
if(!panel)return
let general=!category&&!kind&&!filter.size
let html=general?[['box','Выбор формата','Саше, капсулы и напитки в банках'],['grid','Средства ухода','Для лица, тела, волос и полости рта'],['check','Готовые подарки','Наборы и сертификаты от 10 000 до 100 000 ₽']].map(([ic,t,d])=>`<div class="perk">${icon(ic)}<div><b>${t}</b><small>${d}</small></div></div>`).join(''):''
let cards=ids.slice(0,general?0:3).map(i=>link('product/'+i,`${img(100+i,'','benefit-photo')}<div><b>${products[i][0]} ↗</b><small>${features[i]}</small></div>`,'perk'))
desc.textContent=general?'Сравните форматы продуктов Daigo, подберите уход или выберите подарок.':ids.length?'Откройте карточку товара, чтобы узнать состав, цену и комплектацию.':''

panel.innerHTML=ids.length?`<div class="benefit-grid">${html+cards.join('')}</div>`:'<p>Для выбранных условий товаров нет. Измените фильтры.</p>'
}

function catalogExtras(){
let layout=$('.catalog__layout')||$('.catalog__product-grid'),gridEl=$('.catalog__product-grid')
if(!layout||!gridEl)return
let desc=""
put(layout,'beforebegin',`<div data-extra><div ${jump(177)} class="row flow chips"><b>Вид продукта</b>${groups.map((x,i)=>btn(x,'filter:'+i,'chip '+(i?'':'active'))).join('')}</div><p ${jump(91)} class="muted">${desc}</p></div><div class="catalog-benefits" ${jump(88)}></div><div id="filtered" class="row flow"></div>`)
for(let a of q('main article')){let i=Number(a.querySelector('a')?.hash?.split('/')[1]);if(!products[i])continue;a.dataset.sku=i;let label=features[i]
put(a,'beforeend',`<small ${jump(109)}>${label}</small><a ${jump(120)} href="#buy/${i}">Купить у продавца ↗</a>`,'tile',true)}
put(gridEl,'afterend','<div id="more" style="margin-top:20px"></div>')
put(layout,'afterend',`<div class="section two"><div class="panel tint" ${jump(96)}><h3>Производство в Японии</h3><p>Daigo выпускает B&S Corporation. Узнайте о технологии ферментации и контроле качества продукции.</p>${ext('about','О производителе ↗','link')}</div><div class="panel" ${jump(92)}><h3>Документы линейки</h3><p>Инструкции, свидетельства о регистрации и декларации.</p>${btn('Выбрать документ →','docs','link')}</div></div>`,'',true)
updateGrid()
}
function updateGrid(){
let ar=q('.catalog__product-grid article'),n=0,ids=[];for(let e of q('main article[data-sku]')){let i=+e.dataset.sku,s=slugs[i],v=group(i)
let ok=(!all||!kind||v===kind)&&[...filter].every(x=>x=='groupSet'?v==4:x=='groupGift'?v==5:orig(s).props?.includes(x)||x=='sertificate'&&v==5);if(ok)ids.push(i);if(!ar.includes(e))continue;if(ok)n++;e.hidden=!ok||(!more&&n>9)}
displayBenefits(ids);let week=$('.weekly-products');if(week)week.hidden=!week.querySelector('article:not([hidden])');q('[data-do^="filter:"]').forEach((el,i)=>el.hidden=i>0&&!q('main article[data-sku]').some(e=>group(+e.dataset.sku)==i))
q('[data-do^="filter:"]').forEach((el,i)=>el.classList.toggle('active',kind===i))
if($('#more'))$('#more').innerHTML=n>9&&!more?btn('Показать ещё ('+(n-9)+')','more','btn light'):''
if($('#filtered'))$('#filtered').innerHTML=kind||filter.size?`<span>Найдено товаров — ${ids.length}</span>`+btn('Сбросить фильтры','reset','link'):''
}


function productExtras(){
let c=$('#product-cta')||$('main h1'),h=$('main h1'),s=$('#description')||c.closest('section')||c,rel=id<3?[id==0?1:0,id==2?1:2]:id==3?[4,7]:[0,1]
if(id<2)put(h,'afterend',`<div class="row chips" ${jump(131)}>${[0,1].map(i=>link('product/'+i,(i?'10':'5')+' мл × 30','chip '+(i==id?'active':''))).join('')}</div>`,'',true)
put(c,'beforebegin',`<p class="green" style="margin:10px 0" ${jump(146)}>● В наличии <small> · пример статуса</small></p>`,'',true)
put(c,'afterend',`<div class="stack" style="margin:16px 0"><div ${jump(156)}>${link('buy/'+id,icon('pin')+' Где ещё купить','btn light')}</div>${id<3?`<div class="panel"><h3>Хранение и срок годности</h3><p ${jump(206)}>${id<2?'От 0 до +25 °C в сухом месте без прямого солнечного света.':'Соблюдайте условия хранения на маркировке Daigo Lux.'}</p><p ${jump(207)}>${id==1?'Срок годности смотрите на упаковке.':'Срок годности — 3 года. Дата окончания срока указана на упаковке.'}</p><small>${ext('faq','Вопросы и ответы ↗','link')} ${id===0?ext('https://www.vidal.ru/drugs/daigo',' · Vidal ↗','link'):''}</small></div>`:!slugs[id].includes('sertifikat')?`<p ${jump(206)}>Условия хранения и срок годности указаны на упаковке.</p>`:''}</div>`)
put(s,'afterend',`<div class="panel tint stack"><h3>Документы и материалы</h3><span ${jump(140)}>${ext('quality-and-safety',id<2?'СГР «Дайго» 5 и 10 мл ↗':id==2?'СГР «Дайго Люкс» ↗':'Документы о качестве ↗','link')}</span>${id<8?`<span ${jump(141)}>${btn('Инструкция · PDF ↓','pdf:'+id,'link')} <small>Демонстрационная памятка</small></span>`:''}${id<3?`<span ${jump(210)}>${ext('researches/metabiotiki','Исследования метабиотиков ↗','link')}</span>`:''}</div>`,'pad',true)
put($('main'),'beforeend',`<section class="section"><div class="between"><h2 ${jump(143)}>Другие продукты линейки</h2><span ${jump(161)}>${link('catalog','Вся продукция Daigo →','link')}</span></div><div class="two">${rel.map((n,j)=>`<div class="stack"><b ${jump(j?166:142)}>${j?'Похожий продукт':'Рекомендуем сравнить'}</b>${card(n)}</div>`).join('')}</div></section>`,'pad',true)
}
function render(){
bar()
let key=page=='product'?pagekeys[id]:page=='catalog'?catkeys[category]:'home'
let data=db.pages[key];activeKey=key;$('#native').textContent=blobify(data.head);$('#root').innerHTML=blobify(data.body)
if(page=='buy')$('main').innerHTML='<div></div>'
enhance();countCart();document.body.classList.toggle('is-catalog',page=='catalog')
document.title='Daigo · '+(page=='product'?products[id][0]:pages[page])
}
function route(){
modal.close();let [k,num]=location.hash.slice(1).split('/');page=['home','catalog','product','buy'].includes(k)?k:'home';id=(page=='product'||page=='buy')&&products[+num]?+num:0;category=page=='catalog'&&catkeys[+num]?+num:0;kind=0;pack=0;more=false;filter.clear();render();scrollTo(0,0)
}
function refresh(){let anchor=document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest("article,section,footer,main h1");let old=anchor?.getBoundingClientRect().top;bar();let d=$('.explain'),open=d.open;d.outerHTML=explain();$('.explain').open=open;if(page=='catalog')updateGrid();if(page=='buy'){render();$('.explain').open=open}else if(scrollY>250&&anchor?.offsetWidth)scrollBy(0,anchor.getBoundingClientRect().top-old)}
function addItem(i){if(!products[i])return;let j=page=='product'&&i==id?pack:0,o=cart.find(x=>x.i==i&&x.j==j);if(o)o.qty++;else cart.push({i,j,qty:1});countCart();basket()}
function countCart(){q('a[data-do=cart]').forEach(x=>{let b=x.querySelector('.qtyflag');if(!b){b=document.createElement('span');b.className='qtyflag';x.append(b)}b.textContent=cart.length?cart.reduce((s,c)=>s+c.qty,0):''})}
document.addEventListener('change',e=>{let input=e.target;if(input.matches('.product-variant__input')){let variants=q('.product-variant');pack=variants.indexOf(input.closest('label'));variants.forEach((v,i)=>v.classList.toggle('product-variant--active',i===pack));let cur=variants[pack].querySelector('.product-variant__current'),price=$('.product-variants').nextElementSibling;if(cur&&price&&!price.classList.contains('kf'))price.textContent=cur.textContent}})
document.addEventListener('click',async e=>{
let t=e.target;if(t.closest('.kf')||!t.closest('#root'))return
let b=t.closest('button'),a=t.closest('a'),txt=b?.textContent.trim()||'',aria=b?.getAttribute('aria-label')||'',label=txt||aria
if(t.closest('[data-do="cart"]')){e.preventDefault();e.stopImmediatePropagation();basket();return}
if(label=='Закрыть'){cookieClosed=true;b.closest('section')?.remove();return}
if(aria=='Скрыть информер'){promoClosed=true;$('.head-informer-slot')?.remove();return}
if(label.includes('WELCOME5')){toast('Промокод WELCOME5 · 5% на первый заказ');return}
if(label=='Заказы'||label=='Профиль'){show(label,'<p>Для доступа к личному кабинету перейдите на сайт Daigo.</p>'+ext('','Daigo.ru ↗','btn'));return}
if(t.closest('.catalog-filters__heading')){let el=b.nextElementSibling;el.style.display=getComputedStyle(el).display=='none'?'':'none';b.setAttribute('aria-expanded',el.style.display!='none');return}
if(b?.classList.contains('catalog-filters__clear')){filter.clear();more=false;kind=0;q('.chosen').forEach(e=>e.classList.remove('chosen'));updateGrid();return}
let gift=t.closest('.catalog-filters__options label');if(gift){let v=gift.textContent.includes('Набор')?'groupSet':'groupGift';if(filter.has(v))filter.delete(v);else filter.add(v);gift.classList.toggle('chosen');gift.setAttribute('aria-checked',filter.has(v));more=true;updateGrid();return}
if(aria.includes('товар недели')){let list=$('.weekly-products__list');let forward=aria.startsWith('След');if(innerWidth<768){let idx=((+list.dataset.pos||0)+(forward?1:2))%3;list.dataset.pos=idx;list.children[idx].scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})}else if(forward)list.append(list.firstElementChild);else list.prepend(list.lastElementChild);return}
let menu=t.closest('header li')?.textContent.trim();if(menu=='Партнёрам'||menu=='Врачам'){show(menu,menu=='Партнёрам'?ext('https://lp.daigo.ru/daigob2b','Корпоративным клиентам ↗','link')+ext('https://lp.daigo.ru/vns-welcome-daigo','Партнёрская программа ↗','link'):ext('https://res.daigo.ru','Наблюдательная программа ↗','link')+ext('researches','Исследования ↗','link'));return}
if(b?.closest('.catalog-filters__option')){let val=db.dict[txt]||txt;if(filter.has(val))filter.delete(val);else filter.add(val);b.classList.toggle('chosen');more=true;updateGrid();return}
if(b&&b.closest('.catalog')&&!b.closest('article')){
let n=cats.findIndex(c=>c.replaceAll('ё','е')==txt.replaceAll('ё','е'));if(n>=0){location.hash='catalog/'+(n==category?0:n);return}
if(aria.includes("фильтр")||!txt&&b.querySelector('img[src]')){$('.catalog__sidebar')?.classList.toggle('local-open');return}}
if(/В корзину|Добавить в корзину/i.test(label)){e.preventDefault();let sku=b.closest('article')?.dataset.sku;addItem(sku===undefined?id:+sku);return}
if(/консультаци|звонок/i.test(aria+txt)){show('Консультация',`<p>Демонстрация формы. Данные не отправляются.</p><form class="stack"><label>Имя<input required></label><label>Телефон<input type="tel" required></label><button class="btn">Заказать звонок</button></form>`);return}
if(b&&b.nextElementSibling?.querySelector('[itemprop="acceptedAnswer"]')){let ans=b.nextElementSibling;ans.style.display=ans.style.display=='none'?'block':'none';b.setAttribute('aria-expanded',ans.style.display=='block');return}
if(b?.querySelector('img[alt^="Миниатюра"]')){let big=$('img[alt^="Изображение"]');if(big)big.src=b.querySelector('img').src;q('button:has(img[alt^="Миниатюра"])').forEach(x=>x.classList.toggle('border-primary',x===b));return}
if(txt=='Читать полностью'||txt=='Свернуть'){let p=b.closest('article')?.querySelector('[data-review-id]');if(p){p.classList.toggle('review-clamp');b.textContent=txt=='Свернуть'?'Читать полностью':'Свернуть';return}}
if(txt=='Написать отзыв'){show(txt,ext('catalog/'+slugs[id],'Перейти на сайт Daigo ↗','btn'));return}
if(b?.closest('#reviews')&&!b.closest('article')){let reviews=q('#reviews article');let sel=txt=='Все'||b.classList.contains('selected-tag');q('#reviews button').forEach(x=>x.classList.remove('selected-tag'));if(!sel)b.classList.add('selected-tag');reviews.forEach(x=>x.hidden=!sel&&!x.textContent.includes(txt));return}
if(!a&&t.closest('span')&&['Отзывы','Описание товара'].includes(t.closest('span').textContent.trim())){let target=t.closest('span').textContent.trim()=='Отзывы'?'#reviews':'#description';$(target)?.scrollIntoView();return}
if(txt=='Перейти к статьям')window.open(site+'articles','_blank','noopener')
if(txt=='Посмотреть все'){let e=b.parentElement.parentElement;for(let x of q('[class*="max-h-"]',e))x.style.maxHeight='none';b.hidden=true}
if(aria.startsWith('Открыть описание награды')){show('Награды и сертификаты',b.innerHTML);return}
if(/слайд/i.test(aria)){let r=b.closest('.swiper')||b.parentElement;if(r.matches('.swiper')){moveSlide(r,+aria.match(/\d+/)?.[0]-1);return}while(r&&!r.querySelector('.swiper'))r=r.parentElement;let sw=r?.querySelector('.swiper');if(sw)moveSlide(sw,+aria.match(/\d+/)?.[0]-1);return}
if(aria.includes('видео')||txt.startsWith('Принцип действия'))show('Видео Daigo',ext('','Смотреть на daigo.ru ↗','btn'))
})

function basket(){show('Корзина',cart.length?cart.map(({i,j,qty},n)=>`<div class="between"><div><b>${products[i][0]}</b><small style="display:block">${packs(i)[j][0]} уп. × ${rub(packs(i)[j][1])}</small></div><div class="row qty">${btn('−','minus:'+n,'')} ${qty} ${btn('+','plus:'+n,'')}</div></div>`).join('')+`<h3>Итого ${rub(cart.reduce((s,c)=>s+packs(c.i)[c.j][1]*c.qty,0))}</h3><p>Демонстрационная корзина. Покупки не оформляются.</p>${btn('Продолжить выбор','close')}`:`<p>Корзина пока пуста.</p>${link('catalog','Перейти в каталог','btn')}`)}
function showList(){show('Все 36 коммерческих факторов',`<p>Строки листа «Приоритеты» сгруппированы по статусам из «Анализа КФ». Номер ведёт в таблицу. Кнопка «Показать на сайте» откроет пример и при необходимости включит все КФ.</p><div class="row flow">${Object.entries(pages).slice(1).map(([k,t])=>link(k,t,'chip')).join('')}</div>${[true,false].map(r=>`<h3>${r?'Рекомендовано внедрить · 6':'Внедрить по желанию · 30'}</h3><div class="factors">${KF.filter(x=>x[3]==r).map(factor).join('')}</div>`).join('')}`,true)}
document.addEventListener('click',async e=>{
let a=e.target.closest('a');if(a?.getAttribute('href')?.startsWith('#')){modal.close();if(a.hash==location.hash)route();return}
let action=e.target.closest('[data-do]')?.dataset.do;if(!action)return
let [k,x]=action.split(':'),i=+x
switch(k){
case 'mode':{if(all==!!i)break;all=!!i;kind=0;refresh();break}
case 'filter':kind=i;more=true;updateGrid();break
case 'reset':kind=0;filter.clear();q('.chosen').forEach(x=>x.classList.remove('chosen'));updateGrid();break
case 'more':more=true;updateGrid();break
case 'list':showList();break
case 'jump':{
let item=KF.find(r=>r[0]==i),dest=item[4]=='global'?page:item[4];if(!item[3])all=true;modal.close();history.replaceState(null,'','#'+dest);await navigate();let el=$('[data-k="'+i+'"]')||(i==183?$('.chips'):i==216?$('a[href*="ozon.ru"]'):null);if(el){el.scrollIntoView({block:'center',inline:'nearest'});el.classList.add('spot');setTimeout(()=>el.classList.remove('spot'),2900)}break}
case 'close':modal.close();break
case 'promo':navigator.clipboard?.writeText('WELCOME5').catch(()=>{});toast('Промокод WELCOME5 · скидка 5% на первый заказ');break
case 'cat':cat=i;kind=0;history.replaceState(null,'','#catalog/'+i);render();break
case 'kind':kind=i;render();break
case 'city':city=i;{let y=scrollY;render();scrollTo(0,y)}break
case 'pack':pack=i;render();break
case 'pic':$('.gallery img').src=pics[i];break
case 'slide':slide=i;$('.hero').outerHTML=hero();break
case 'orders':case 'profile':show(k=='orders'?'Заказы':'Профиль',`<p>Личный кабинет доступен на основном сайте. В прототипе можно выбрать товары и проверить корзину.</p>${btn('Открыть корзину','cart')}`);break
case 'cart':basket();break
case 'add':addItem(i);break
case 'minus':case 'plus':cart[i].qty+=k=='plus'?1:-1;if(!cart[i].qty)cart.splice(i,1);countCart();basket();break
case 'call':show('Консультация',`<p>Оставьте контакт для обратного звонка. Это пример формы, данные никуда не отправляются.</p><form class="stack" id="call"><label>Имя<input required placeholder="Ваше имя"></label><label>Телефон<input type="tel" required minlength="6" placeholder="+7 (___) ___-__-__"></label><button class="btn">Заказать звонок</button></form>`);break
case 'chat':show('Связь с Daigo',`<p>Выберите канал бренда или оставьте заявку на звонок. Для примера чата поддержки используется локальная форма.</p>${ext('https://t.me/daigoru','Канал Daigo в Telegram ↗','btn light')}${btn('Заказать звонок','call')}`);break
case 'social':show(i?'YouTube':'Одноклассники',`<p>Место для официальной страницы Daigo. Адрес аккаунта нужно подтвердить перед публикацией.</p>${btn('Понятно','close')}`);break
case 'docs':show('Документы и инструкции',ext('quality-and-safety','Свидетельства и декларации ↗','link')+'<p>Памятки в PDF для демонстрации интерфейса</p>'+products.slice(0,8).map((p,n)=>btn(p[0]+' · PDF ↓','pdf:'+n,'doc')).join(''));break
case 'pdf':{let a=document.createElement('a');a.href=pdf[i];a.download=products[i][0]+' — памятка.pdf';a.click();break}
case 'quiz':show('Что вас интересует?',`<p>Шаг 1 из 2 · Формат продукта</p>${btn('Метабиотики','budget:1')}${btn('Средства ухода','budget:3','btn light')}${btn('Другие БАДы','budget:2','btn light')}`);break
case 'budget':show('Бюджет на покупку',`<p>Шаг 2 из 2 · Выберите верхнюю границу</p>${[15000,30000,120000].map(v=>btn(v==120000?'Без ограничения':'До '+rub(v),'result:'+(i*1000000+v),'btn light')).join('')}${btn('Назад','quiz','link')}`);break
case 'result':{let ns=sets[Math.floor(i/1000000)].filter(n=>products[n][2]<=i%1000000);show('Результат подбора',(ns.length?ns.map(n=>link('product/'+n,products[n][0]+' · '+rub(products[n][2])+' →','btn light')).join(''):'<p>В этом бюджете нет подходящих товаров. Попробуйте увеличить сумму.</p>')+btn('Подобрать заново','quiz','link'));break}
}})
document.addEventListener('submit',e=>{e.preventDefault();show('Форма заполнена','<p>Демонстрация завершена. Данные не сохранены, звонок не заказан.</p>'+btn('Закрыть','close'))})
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()})
window.addEventListener('hashchange',navigate);await navigate()





})().catch(failure);
