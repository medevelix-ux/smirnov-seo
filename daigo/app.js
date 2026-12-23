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
  const [type,num]=location.hash.slice(1).split('?')[0].split('/')
  const key=type==='product'?pagekeys[+num]||'product':type==='catalog'?catkeys[+num]||'catalog':'home'
  const needCatalog=type==='catalog'||type==='buy'||type==='article'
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



// Article variants share articleHTML and use the same feature registry for comparison and annotation.
const Ekeys=['original','basic','advanced','maximum'], Enames=['Исходный','Базовый','Расширенный','Максимальный']
const Eroutes={experts:'Все эксперты',expert:'Профиль специалиста','editorial-policy':'Редакционная политика','medical-review':'Как мы проверяем медицинские материалы','expert-council':'Экспертный совет','research-policy':'Принципы работы с научными источниками'}
const Egroup=['Авторство','Медицинское рецензирование','Доказательная база','Экспертный контент','Прозрачность редакции','Профили специалистов','Дополнительные материалы','Обратная связь']
const Efeatures=[
['by',0,1,'Автор и квалификация','Роль и биография помогают оценить компетенцию автора.','Экспертность','Автор, редактор',1],
['edit',0,2,'Медицинский редактор','Виден ответственный за точность формулировок.','Доверие','Медредактор'],
['team',0,3,'Соавтор и вклад команды','Читатель видит границы ответственности участников.','Опыт','Диетолог, врач, редактор'],
['review',1,1,'Рецензент и дата','Пользователь знает, кому поручена проверка.','Доверие','Врач-рецензент'],
['status',1,2,'Статус и порядок проверки','Видны этапы и глубина рецензирования.','Доверие','Редакция и врач'],
['guides',2,1,'Клинические рекомендации','Сноски ведут к рекомендациям и первичным данным.','Авторитетность','Медицинский автор',0],
['refs',2,2,'Библиография и обратные ссылки','Читатель может проверить вывод и вернуться к абзацу.','Авторитетность','Научный редактор'],
['study',2,3,'Разбор исследования','Результаты отделены от ограничений выборки.','Экспертность','Врач и научный редактор'],
['views',3,2,'Экспертные комментарии','Примеры уточняют, как применять информацию.','Опыт','Гастроэнтеролог',1],
['case',3,3,'Учебный случай','Разбор ошибки показывает ход рассуждений специалиста.','Опыт','Практикующий врач'],
['policy',4,1,'Политика и коммерческий интерес','Каталог отделён от медицинских рекомендаций.','Доверие','Издатель и редакция'],
['history',4,2,'История изменений','Понятно, когда и почему пересматривался текст.','Доверие','Ответственный редактор'],
['board',4,3,'Совет и отбор источников','Описаны критерии выбора публикаций.','Авторитетность','Экспертный совет'],
['people',5,1,'Персональные страницы','Читатель может проверить сведения об участниках.','Экспертность','Редактор профилей',1],
['career',5,2,'Квалификация и портфолио','Профессиональный путь и разные роли помогают понять квалификацию.','Опыт','Специалисты и редакция'],
['science',5,3,'Научная и публичная деятельность','Публикации и выступления собраны по направлениям.','Авторитетность','Научный редактор'],
['film',6,3,'Видеоблок с расшифровкой','Сценарий доступен также в текстовом виде.','Опыт','Врач, видеоредактор'],
['files',6,3,'Печатные материалы','Памятками можно воспользоваться на приёме.','Опыт','Врач и дизайнер'],
['quote',6,3,'Цитирование','Готовая ссылка сохраняет авторство и версию.','Авторитетность','Редактор'],
['rate',7,0,'Оценка полезности','Помогает выбрать темы для уточнения.','Доверие','Редактор',2],
['error',7,2,'Сообщение об ошибке','Читатель может указать неточность.','Доверие','Редактор обратной связи'],
['ask',7,3,'Вопросы врачу','Общие вопросы дополняют основной материал.','Экспертность','Врач и модератор']
].map(([id,g,min,title,why,aspect,cost,base=0])=>({id,g,min,title,why,aspect,cost,base}))
let EL=2, Ehide=false,Eglow=false,Erole='author',Epos=null
const Ef=id=>Efeatures.find(x=>x.id===id),Ehas=id=>EL>=Ef(id).min
function Epick(){
 let value=new URLSearchParams(location.hash.split('?')[1]||'').get('eeat')
 try{if(!Ekeys.includes(value))value=localStorage.getItem('daigo.eeat')}catch{}
 EL=Ekeys.includes(value)?Ekeys.indexOf(value):2
 try{localStorage.setItem('daigo.eeat',Ekeys[EL])}catch{}
}
const Eurl=(path='article',lev=EL)=>'#'+path+'?eeat='+Ekeys[lev], Ehref=(path,t)=>`<a href="${Eurl(path)}">${t}</a>`
const Ebtn=(a,t)=>`<button type="button" data-ec="${a}">${t}</button>`
const Edemo='Демонстрация · Профили, комментарии и даты проверки условны. Врач материал не проверял.'
function Epanel(){
 if(page!=='article')return ''
 return `<div class="ep">${Ehide?Ebtn('hide','Показать панель E-E-A-T · '+Enames[EL]):`<div class="ep-line"><strong>Уровень проработки E-E-A-T</strong><div role="group" aria-label="Уровень проработки E-E-A-T">${Enames.map((n,i)=>`<button data-ec="level:${i}" aria-pressed="${i===EL}">${n}</button>`).join('')}</div></div><div class="ep-actions"><label><input type="checkbox" data-ec="glow" ${Eglow?'checked':''}> Подсветить изменения</label>${Ebtn('info','Что изменилось')}${Ebtn('compare','Сравнить версии')}${Ebtn('link','Скопировать ссылку на версию')}${Ebtn('hide','Скрыть панель')}</div>`}</div>`
}
const Estages=[
['Сохранён исходный макет для сравнения.','Автор макета','Минимальная','Проверять ссылки и актуальность текста.','Нет отдельного рецензирования.'],
['Краткое авторство и отдельная медицинская проверка.','Автор и профильный врач','Невысокая','Сверять рекомендации при изменении источников.','Нет истории правок и подробного разбора данных.'],
['Редактор и практикующий врач поясняют спорные вопросы.','Автор, медредактор, врач-рецензент','Средняя','Вести журнал правок, обновлять профили и разбирать замечания.','Нет отдельного разбора исследований и мультимедиа.'],
['Команда специалистов готовит исследовательские и практические материалы.','Врач-автор, диетолог, медредактор, рецензент','Высокая','Пересматривать литературу, обновлять файлы и модерировать вопросы.','Потребуется постоянное участие специалистов и производство видео.']]
function Ecompare(){
 show('Сравнить версии',`<div class="ex"><p>✓ Есть · ◐ Частично · — Нет. Сравниваем возможности макета, включая демонстрационные блоки.</p><div class="ex-scroll" tabindex="0"><table><thead><tr><th>Элемент страницы</th>${Enames.map(n=>`<th>${n}</th>`).join('')}</tr></thead><tbody>${Egroup.map((g,i)=>`<tr><th colspan="5">${g}</th></tr>${Efeatures.filter(f=>f.g===i).map(f=>`<tr><td>${f.title}</td>${Ekeys.map((k,j)=>`<td class="${EL===j?'ep-now':''}">${j>=f.min?'✓':!j&&f.base?'◐':'—'}</td>`).join('')}</tr>`).join('')}`).join('')}</tbody></table></div></div>`,true)
}
function Einfo(){
 const [intro,staff,work,care,limit]=Estages[EL]
 show('Что изменилось · '+Enames[EL],`<div class="ex"><p>${intro}</p><ul>${Efeatures.filter(f=>f.min===EL).map(f=>`<li><b>${f.title}.</b> ${f.why}</li>`).join('')}</ul><p><b>Команда</b> · ${staff}</p><p><b>Трудоёмкость</b> · ${work}</p><p><b>Поддержка</b> · ${care}</p><p><b>Ограничения</b> · ${limit}</p>${Ebtn('schema','Пример JSON-LD')}</div>`)
}
const Ea={
 author:['Анна Александровна Иванова','Гастроэнтеролог','Автор','15','Гастрит и питание','Подготовка текста и разбор симптомов'],
 reviewer:['Михаил Олегович Лавров','Врач-гастроэнтеролог, к. м. н.','Рецензент','18','Язвенная болезнь','Клиническое рецензирование'],
 editor:['Елена Викторовна Лескова','Медицинский редактор','Редактор','11','Доказательная медицина','Медицинское редактирование и проверка источников'],
 coauthor:['Ольга Ильинична Кедрова','Врач-диетолог','Соавтор','12','Диетология','Разработка примеров питания']}
const Eroles=()=>['author','reviewer',...(Ehas('edit')?['editor']:[]),...(Ehas('team')?['coauthor']:[])]
function Eface(k){return k==='author'?`<img class="eface" src="${pics.doctor}" alt="">`:`<span aria-hidden="true" class="eface e-${k}">${Ea[k][0].split(' ').filter((_,i)=>i!==1).map(s=>s[0]).join('')}</span>`}
function Eperson(k,full=false){
 let [n,job,r,y,topic,task]=Ea[k]
 return `<div class="eperson">${k==='reviewer'&&!full&&!Ehas('status')?'':Eface(k)}<div><small>${r}</small>${Ehref('expert/'+k,n)}<span>${job}${Ehas('edit')||full?' · стаж '+y+' лет':''}</span>${full?`<p>${task}. Специализация — ${topic.toLowerCase()}.</p>`:k==='author'?'<small>Кандидат медицинских наук</small>':''}</div></div>`
}
const Emark=(id,s,tag='div')=>Ehas(id)?`<${tag} data-ef="${id}">${s}</${tag}>`:''
const Edisc=`<small class="edemo">${Edemo}</small>`
function Ehead(){
 return `<div class="ex ehead">${Edisc}<div class="epair">${Emark('by',Eperson('author'))}${Emark('review',Eperson('reviewer'))}</div>
 ${Emark('edit','Медицинский редактор · '+Ehref('expert/editor',Ea.editor[0]))}
 ${Emark('team',`<details><summary>Команда и вклад специалистов · 4 участника</summary>${Eroles().map(k=>Eperson(k,true)).join('')}</details>`)}
 <div class="edates">Опубликовано 19.12.2023 · Обновлено 23.12.2026 · <span id="dg-time"></span></div>
 <div data-ef="${Ehas('status')?'status':'review'}">${Ehas('status')?'<span class="etag">Образец статуса · проверено врачом</span>':'Дата проверки · образец'} 23.12.2026 ${Ehas('status')?Ehref('medical-review','Как мы проверяем материалы'):''}</div></div>`
}
function Ecomment(i){
 const [title,body]=[['Комментарий гастроэнтеролога','Для беседы полезнее конкретный пример обеда, чем пометка «питался правильно». Вспомните, что изменилось по сравнению с обычным днём.'],['Распространённое заблуждение','Две похожие упаковки не означают одинаковые правила приёма. Принесите на консультацию инструкции ко всем назначенным препаратам и отметьте места, которые кажутся противоречивыми.'],['Мнение медицинского рецензента','Разделите вопросы на две группы. Первая — что делать, если самочувствие изменится. Вторая — как и когда оценить результат курса, даже если жалоб больше нет.']][i]
 return Emark('views',`<div class="ex einsight"><strong>${title}</strong><p>${body}</p>${Eperson(i?'reviewer':'author')}</div>`)
}
const Epm='https://pubmed.ncbi.nlm.nih.gov/'
const Estudy=`<h2>Что говорят исследования</h2><p><b>Choi I. J. и соавторы, 2020.</b> Family History of Gastric Cancer and Helicobacter pylori Treatment.</p><p>В одноцентровом двойном слепом рандомизированном исследовании изучали риск рака желудка у людей с H. pylori, у которых близкий родственник первой степени перенёс рак желудка.</p><p>При медиане наблюдения 9,2 года рак желудка выявили у 10 участников группы лечения (1,2%) и 23 участников группы плацебо (2,7%). <a href="${Epm}31995688/">Оригинал исследования ↗</a></p><p><b>Ограничения.</b> Изучалась группа с семейным риском в одном центре. Состав меню не сравнивали.</p><p><b>Комментарий рецензента · пример.</b> Переносить эти цифры на свой личный риск или на эффект отдельного блюда нельзя.</p><h3>Что известно и что пока не доказано</h3><p>Существуют схемы медикаментозного лечения инфекции. Это исследование не доказывает, что какой-либо рацион или БАД может заменить терапию.</p>`
const Ecase=`<div class="einsight"><small>Учебная ситуация · вымышленный пример</small><h3>Пример из клинической практики</h3><p>Человек заметил тяжесть после обеда и сразу исключил хлеб, молоко и свежие овощи.</p><p><b>Ошибка.</b> Одновременно изменились несколько условий, в том числе размер порции.</p><p><b>Комментарий специалиста.</b> Сравните записи за разные дни. Что менялось кроме состава еды? Обсудите наблюдения с врачом.</p><b>Вывод.</b> Совпадение по времени ещё не указывает на причину.</div>`
const Escript=['Запишите, когда вы ели и что входило в блюдо.','Отдельно отметьте, когда появились ощущения и сколько они длились.','Возьмите записи на приём и спросите, что стоит уточнить.']
function Efilm(){return `<div class="efilm">${Eface('author')}<div><small>Демо видеоблока · 00:15 · без записи врача</small><h3>Как подготовить дневник к приёму</h3>${Ehref('expert/author',Ea.author[0])}<p>${Ebtn('play','▶ Воспроизвести демо')}</p></div></div><details><summary>Текстовая расшифровка сценария</summary><p>${Escript.join(' ')}</p></details>`}

const Efiles=[['Дневник питания','Заполняйте по одной строке после каждого приёма пищи.','Время','Блюдо и состав','Размер порции','Заметки'],['Вопросы к врачу','Отметьте вопросы, которые хотите обсудить. Запишите ответы на приёме.','Как принимать лекарства относительно еды?','Какие ограничения относятся ко мне?','Когда нужен контрольный тест?','Что делать при изменении самочувствия?'],['Таблица наблюдений за самочувствием','Записывайте наблюдения отдельно от предположений о причинах.','Дата и время','Ощущения','Длительность','Что менялось']]
function Eprint(i){
 const [t,p,...fields]=Efiles[i]
 return `<!doctype html><html lang="ru"><meta charset="utf-8"><title>${t}</title><style>body{font:17px/1.5 Arial;margin:5%;color:#163456}table{border-collapse:collapse;width:100%;table-layout:fixed}td,th{padding:8px;border:1px solid #9faec1;height:44px;overflow-wrap:anywhere}p{margin:18px 0}article{border-bottom:1px solid #999;height:120px}@media print{button{display:none}}</style><body>Daigo · Материал для печати<h1>${t}</h1><p>${p}</p>${i===1?fields.map(x=>`<article>□ ${x}</article>`).join(''):`<table><tr>${fields.map(x=>`<th>${x}</th>`).join('')}</tr>${'<tr><td></td><td></td><td></td><td></td></tr>'.repeat(10)}</table>`}<p>Демонстрационная памятка. Не заменяет консультацию врача.</p><button onclick="window.print()">Печать</button></body></html>`
}
function Etools(){return `<h2>Полезные материалы</h2>${Efiles.map(([t],i)=>`<div class="efile"><b>${t}</b>${Ebtn('view:'+i,'Посмотреть')}${Ebtn('save:'+i,'Скачать HTML')}</div>`).join('')}`}
function Equestions(){return `<h2>Вопросы врачу</h2><small>Учебные ответы · без индивидуальных консультаций</small>${[['Нужно ли записывать перекусы?','Да, если хотите обсудить полный распорядок дня. Добавьте напитки и примерное время.'],['Что взять с собой на повторный приём?','Подготовьте предыдущие назначения, заключения и список вопросов, которые возникли за время курса.']].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p>${Eperson('reviewer')}<small>Пример ответа от 23.12.2026</small></details>`).join('')}${Ebtn('ask','Задать вопрос')}`}
function Eend(){
 return `<div class="ex">
 ${Emark('history',`<details><summary>История изменений статьи</summary><p>19.12.2023 · Публикация оригинала Daigo.</p><p>23.12.2026 · В макет добавлены таблица замен, примеры меню и источники. Уточнены формулировки об ограничениях рациона.</p><p>Повторная медицинская проверка · образец этапа, ожидает рецензента.</p></details>`)}
 ${Emark('quote',Ebtn('cite','Цитировать статью'))}
 ${Emark('people',`<h2>Кто подготовил материал</h2>${Edisc}${Eroles().map(k=>Eperson(k,true)).join('')}${Ehref('expert/author','Другие материалы автора')} · ${Ehref('experts','Все эксперты')}`)}
 ${Emark('policy',`<p><b>Коммерческий интерес.</b> Daigo продаёт продукцию из каталога. Сведения о товарах размещены отдельно от текста статьи. Участие специалистов в работе с брендом показано условно.</p>${Ehref('editorial-policy','Редакционная политика')}`)}
 ${Emark('career',`<p>${Ehref('experts','Квалификация и опыт специалистов')} · ${Ehref('medical-review','Порядок медицинской проверки')}</p>`)}
 ${Emark('error',Ebtn('error','Сообщить об ошибке'))}
 ${Emark('board',`<p>${Ehref('expert-council','Экспертный совет')} · ${Ehref('research-policy','Как выбираем научные источники')}</p>`)}
 ${Emark('science',Ehref('expert/author','Научная деятельность автора'))}</div>`
}
function Earticle(){
 if(!EL)return
 const root=$('.dg-article'),at=(s,h,where='beforebegin')=>root.querySelector(s).insertAdjacentHTML(where,h)
 $('.dg-meta').remove();$('.dg-by').outerHTML=Ehead()
 $('.dg-expert').outerHTML=Ecomment(0)
 at('[data-part="8"]',Ecomment(1));at('[data-part="9"]',Ecomment(2))
 at('[data-part="4"]',Emark('film',Efilm())+Emark('case',Ecase))
 at('[data-part="11"]',Emark('files',Etools()))
 at('[data-part="13"]',Emark('study',Estudy))
 at('[data-part="14"]',Emark('ask',Equestions()))
 $('.dg-author').outerHTML=Eend()
 $('.dg-item').remove();root.querySelector('.dg-text').classList.add('ex-body')
 const goods=$('.dg-goods');root.append(goods);goods.classList.add('ecommercial')
 goods.insertAdjacentHTML('afterbegin','<small>Коммерческий раздел · Каталог</small>')
 const refs=$('.dg-refs')
 refs.insertAdjacentHTML('beforeend',`<li data-ef="guides" data-part="ref-7" tabindex="-1"><a href="${Epm}39626064/">ACG Clinical Guideline: Treatment of Helicobacter pylori Infection ↗</a></li><li data-part="ref-8" tabindex="-1"><a href="${Epm}31995688/">Choi I. J. и соавт. Family History of Gastric Cancer and Helicobacter pylori Treatment ↗</a></li>`)
 at('[data-part="8"] + p',' <sup><button data-read="ref-7">[7]</button></sup>','beforeend')
 at('[data-part="2"] + p',' <sup><button data-read="ref-8">[8]</button></sup>','beforeend')
 if(Ehas('refs')){
 refs.dataset.ef='refs'
 const meta=['NIDDK · Справочный материал','NIDDK · Справочный материал','NIDDK · Питание и язвенная болезнь','NIDDK · Питание при гастрите','South Tees Hospitals NHS Foundation Trust · Памятка','CDC · Обзор для пациентов','Chey W. D. и соавт. · American Journal of Gastroenterology, 2024 · Клинические рекомендации · PMID 39626064 · DOI 10.14309/ajg.0000000000002968','Choi I. J. и соавт. · New England Journal of Medicine, 2020 · Рандомизированное исследование · PMID 31995688 · DOI 10.1056/NEJMoa1909666']
 Array.from(refs.children).forEach((li,i)=>li.insertAdjacentHTML('beforeend',`<small>${meta[i]}</small>${Ebtn('backref:'+(i+1),'↑ К тексту')}`))
 }
 for(const [idx,title] of [['film','Как вести дневник'],['case','Учебный пример'],['files','Полезные материалы'],['study','Что говорят исследования'],['ask','Вопросы врачу']]){
 const box=root.querySelector('[data-ef="'+idx+'"]');if(!box)continue
 box.dataset.part=idx;box.tabIndex=-1
 const prev=q('.dg-grid h2[data-part]',root).filter(h=>h.compareDocumentPosition(box)&4).pop()
 for(const list of q('.dg-index>ol,.dg-side>ol',root)){
 const li=list.querySelector('[data-read="'+prev.dataset.part+'"]').parentNode
 if(!li.querySelector('details'))li.insertAdjacentHTML('beforeend','<details><summary>Подразделы</summary></details>')
 li.querySelector('details').insertAdjacentHTML('beforeend',`<button data-read="${idx}">${title}</button>`)
 }
 }
}
const Epolicies={
 'editorial-policy':[['Цель публикации','Помочь читателю подготовить вопросы врачу. Медицинские выводы отделяем от описаний товаров.'],['Авторство и интересы','Указываем вклад каждого участника. Издатель продаёт продукцию Daigo. Перед работой специалист раскрывает финансовые связи.'],['Исправления','Редактор сверяет замечание с первоисточником и передаёт клинические правки врачу. Существенные изменения фиксируются в истории.']],
 'medical-review':[['1. Подготовка','Автор связывает утверждения с публикациями, редактор проверяет даты, выборку и терминологию.'],['2. Рецензирование','Профильный врач оценивает безопасность, противопоказания и соответствие выводов источникам. Спорные вопросы возвращаются автору.'],['3. Повторная проверка','После согласования правок указываются имя рецензента и дата. При изменении рекомендаций материал пересматривается.']],
 'research-policy':[['Приоритет источников','Сначала изучаем актуальные клинические рекомендации и систематические обзоры, затем оригинальные публикации.'],['Критическая оценка','Проверяем дизайн, размер и состав выборки, контрольную группу, ограничения и финансирование. Не переносим выводы на другие группы без обоснования.'],['Проверяемость','Указываем журнал, дату, ссылки на оригиналы и идентификаторы при наличии. Результаты отделяем от интерпретации.']],
 'expert-council':[['Задачи совета','Обсуждение разногласий, проверка конфликтов интересов и пересмотр статей после обновления рекомендаций.'],['Состав','Пример распределения ролей по направлениям работы.']]}
const Elabels=['Авторские статьи','Проверенные материалы','Научные публикации','Выступления','Публикации в СМИ','Ответы на вопросы']
function Eportfolio(k,i){
 let [n,job,r,y,topic,task]=Ea[k]
 const article=Ehref('article',articleTitle)
 return [(k==='author'||k==='coauthor')?article:'Авторских статей пока нет.',k==='reviewer'?article:'Проверенных материалов пока нет.','Исследования и журнальные публикации · подтверждённых записей нет. В карточке публикации предусмотрены журнал, год и DOI.','Конференции, доклады и видеолекции · записи не предоставлены.','Интервью и экспертные комментарии · подтверждённых публикаций нет.',k==='reviewer'?Ebtn('answers','Вопросы читателей о дневнике и повторном приёме →'):'Ответов пока нет.'][i]
}
function Eprofile(k){
 const [n,job,r,y,topic,task]=Ea[k],start=2026-Number(y),tab=k==='reviewer'?1:0
 return `<div class="eprofile">${Eface(k)}<div><small>${r} · демонстрационный профиль</small><h1>${n}</h1>${job} · Стаж ${y} лет</div></div>
 <p>${task}. Основное место работы — учебный центр «Пример». Направление работы — ${topic.toLowerCase()}. ${k==='editor'?'Редактирует просветительские статьи для пациентов.':'Консультирует взрослых и участвует в подготовке памяток для пациентов.'}</p>
 <h2>Образование и квалификация</h2><p>${start-2} · Медицинский факультет, лечебное дело. ${start} · ${k==='editor'?'Подготовка по медицинской журналистике':'Ординатура по специальности «'+(k==='coauthor'?'Диетология':'Гастроэнтерология')+'»'}.</p>
 ${Emark('career',`<details open><summary>Профессиональный путь</summary><p>${start}–2020 · Учебная клиника, подготовка материалов по направлению «${topic}». С 2020 · Центр «Пример», разработка образовательных программ для взрослых.</p><p>2021 · Дополнительное образование по оценке исследований. 2025 · Повышение квалификации по коммуникации с пациентами.</p><p>Аккредитация и членство в ассоциациях не подтверждены. Внешние профили не предоставлены.</p><div class="edocs">${['Диплом','Сертификат'].map(t=>Ebtn('doc:'+t,t+' · Образец')).join('')}</div></details>`)}
 ${Emark('science',`<details><summary>Научная биография и сотрудничество</summary><p>Учебный пример научного направления — ${topic.toLowerCase()} и понятность рекомендаций для пациентов. Научные профили и профессиональные достижения не подтверждены.</p><p>Сотрудничество с Daigo в макете — ${task.toLowerCase()}. Образец даты обновления профиля · 23.12.2026.</p></details>`)}
 <h2>Материалы специалиста</h2>
 ${Ehas('career')?`<div class="etabs">${Elabels.slice(0,EL===3?6:2).map((t,i)=>`<button data-ec="tab:${i}" aria-pressed="${i===tab}">${i===0&&EL===2?'Авторские материалы':t}</button>`).join('')}</div>`:''}
 <p id="eportfolio" aria-live="polite">${Eportfolio(k,tab)}</p>`
}
function Epage(){
 let t=Eroutes[page]
 return `<div class="dg-article ex epage">${Ehref('article','← Вернуться к статье')}${Edisc}${page==='expert'?Eprofile(Erole):`<h1>${t}</h1>${(Epolicies[page]||[]).map(([h,p])=>`<h2>${h}</h2><p>${p}</p>`).join('')}${['experts','expert-council'].includes(page)?Eroles().map(k=>Eperson(k,true)).join(''):''}`}<nav>${Object.entries(Eroutes).filter(([k])=>k!=='expert'&&k!==page&&(EL===3||!['expert-council','research-policy'].includes(k))).map(([k,t])=>Ehref(k,t)).join(' ')}${Ehref('article','К статье →')}</nav></div>`
}

function Eschema(){
 const org='https://example.invalid/#organization',url='https://example.invalid/articles/diet',ref=k=>({'@id':k==='org'?org:url+'#'+k})
 const graph=[{'@type':'Organization','@id':org},{'@type':'BreadcrumbList',...ref('crumbs'),itemListElement:[]},{'@type':'MedicalWebPage',...ref('page'),breadcrumb:ref('crumbs'),mainEntity:ref('article'),reviewedBy:EL?ref('reviewer'):undefined,lastReviewed:null},{'@type':['Article','BlogPosting'],...ref('article'),author:(EL===3?['author','coauthor']:['author']).map(ref),editor:EL>=2?ref('editor'):undefined,datePublished:'2023-12-19',dateModified:null,citation:q('.dg-refs a').map(a=>a.href),publisher:ref('org'),video:EL===3?ref('video'):undefined}]
 for(const k of EL?Eroles():['author'])graph.push({'@type':'ProfilePage',...ref('profile-'+k),mainEntity:ref(k)},{'@type':'Person',...ref(k),name:null,sameAs:[],affiliation:ref('org'),worksFor:null,alumniOf:[],hasCredential:[],knowsAbout:[]})
 if(EL===3)graph.push({'@type':'VideoObject',...ref('video'),contentUrl:null})
 show('JSON-LD · схема для разработки','<p>Пример без публикации разметки. Пустые поля требуют подтверждения.</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>',true)
 modal.querySelector('pre').textContent=JSON.stringify({'@context':'https://schema.org','@graph':graph},null,2)
}
function Ehighlight(){
 const root=$('.dg-article');if(!root)return
 q('.elabel',root).forEach(n=>n.remove())
 for(let n of q('[data-ef]',root)){
 const f=Ef(n.dataset.ef),on=!!(Eglow&&EL&&f.min===EL)
 n.classList.toggle('eoutline',on)
 if(on){
 const b=document.createElement('button')
 b.className='elabel';b.textContent=f.title;b.dataset.ec='hint:'+f.id
 b.title=f.title+'. '+f.why+' '+f.aspect+' · '+f.cost
 n.prepend(b)
 }
 }
}
function Eanchor(){
 if(!$('.dg-article')||page!=='article')return
 const y=$('#bar').offsetHeight+40
 const a=q('.dg-article [data-part],.dg-article h1,.dg-cover,.dg-index,.dg-week,.dg-tags,.dg-author,.dg-bottom .ex,.dg-article [data-ef]').filter(n=>n.offsetHeight&&n.getBoundingClientRect().top<=y+180).sort((a,b)=>Math.abs(a.getBoundingClientRect().top-y)-Math.abs(b.getBoundingClientRect().top-y)).map(n=>[n.dataset.part?'[data-part="'+n.dataset.part+'"]':n.dataset.ef?'[data-ef="'+n.dataset.ef+'"]':n.matches('.dg-author,.dg-bottom .ex')?'.dg-bottom':n.tagName==='H1'?'h1':'.'+n.classList[0],n.getBoundingClientRect().top-y])
 return {a,scroll:scrollY,open:$('.dg-index').open,faq:q('.dg-grid .dg-text>details').map(n=>n.open),day:$('.dg-week [aria-pressed=true]')?.dataset.day}
}
function Erestore(p){
 if(!p||page!=='article')return
 $('.dg-index').open=p.open
 q('.dg-grid .dg-text>details').forEach((n,i)=>n.open=p.faq[i]||false)
 if(p.day)$('[data-day="'+p.day+'"]')?.click()
 if(p.scroll<8){scrollTo(0,0);return}
 for(let [selector,delta] of p.a){
 const n=$('.dg-article '+selector)
 if(n&&n.offsetHeight){scrollBy(0,n.getBoundingClientRect().top-delta-$('#bar').offsetHeight-40);return}
 }
 scrollTo(0,p.scroll)
}
function Ecopy(t){
 const fallback=()=>{show('Скопируйте текст','<textarea readonly style="width:100%;height:100px"></textarea>');const a=modal.querySelector('textarea');a.value=t;a.select()}
 if(!navigator.clipboard)return fallback()
 navigator.clipboard.writeText(t).then(()=>toast('Скопировано'),fallback)
}
function Eform(question){
 show(question?'Задать вопрос':'Сообщить об ошибке',`<form class="ex" id="eform"><p>Демонстрация без отправки данных. Не указывайте личные сведения или информацию о здоровье. Форма не предназначена для консультаций.</p><label>${question?'Общий вопрос по статье':'Что нужно исправить?'}<textarea required maxlength="600" rows="5"></textarea></label><button>Отправить в деморежиме</button></form>`)
 $('#eform').onsubmit=e=>{e.preventDefault();e.stopPropagation();if(!e.target.querySelector('textarea').value.trim())return toast('Введите текст');show('Готово · демонстрация','<p>Форма успешно заполнена. Сообщение не отправлено и не сохранено.</p>')}
}
let Ereturn={}, Eanswers=false
document.addEventListener('click',function(e){
 const b=e.target.closest('[data-ec]'),ref=e.target.closest('sup [data-read]')
 if(ref)Ereturn[ref.dataset.read]=ref
 if(!b)return
 const [a,x]=b.dataset.ec.split(':'),i=+x
 if(a==='level'&&i!==EL){
 const p=Eanchor()
 history.replaceState(null,'',Eurl('article',i));Epick()
 const opened=$('.explain').open
 render();$('.explain').open=opened;Erestore(p);$('[data-ec="level:'+x+'"]').focus({preventScroll:true})
 }
 if(a==='glow'){Eglow=b.checked;Ehighlight();if(!EL&&Eglow)toast('Исходная версия — точка сравнения')}
 if(a==='hide'){const p=Eanchor();Ehide=!Ehide;bar();Erestore(p);window.dispatchEvent(new Event('resize'))}
 if(a==='compare')Ecompare()
 if(a==='info')Einfo()
 if(a==='schema')Eschema()
 if(a==='hint'){const f=Ef(x);show(f.title,`<p>${f.why}</p><p>${f.aspect} · ${f.cost}</p>`)}
 const link=location.href.split('#')[0]+Eurl()
 if(a==='link')Ecopy(link)
 if(a==='cite'||a==='citation'){
 const citation=Eroles().filter(k=>['author','coauthor'].includes(k)).map(k=>Ea[k][0]).join(', ')+'. '+articleTitle+'. Daigo, 19.12.2023. Демонстрационный макет, авторы вымышлены. '+link
 if(a==='cite'){show('Цитировать статью','<p style="overflow-wrap:anywhere"></p>'+Ebtn('citation','Скопировать описание'));modal.querySelector('p').textContent=citation}else Ecopy(citation)
 }
 if(a==='error'||a==='ask')Eform(a==='ask')
 if(a==='view'||a==='save'){
 const u=URL.createObjectURL(new Blob([Eprint(i)],{type:'text/html;charset=utf-8'}))
 const l=document.createElement('a');l.href=u;if(a==='save')l.download='daigo-'+['diary','questions','observations'][i]+'.html';else{l.target='_blank';l.rel='noopener'}l.click();setTimeout(()=>URL.revokeObjectURL(u),120000)
 }
 if(a==='tab'){
 for(const v of q('.etabs button'))v.setAttribute('aria-pressed',String(v===b))
 $('#eportfolio').innerHTML=Eportfolio(Erole,i)
 }
 if(a==='answers'){Eanswers=true;location.hash=Eurl()}
 if(a==='doc')show(x,'<div style="padding:48px;border:2px solid #aac6ff;text-align:center">Образец · '+x+'<br>Место для подтверждённого документа</div>')
 if(a==='backref'){
 const el=Ereturn['ref-'+x]?.isConnected?Ereturn['ref-'+x]:$('sup [data-read="ref-'+x+'"]')
 if(el?.closest('details'))el.closest('details').open=true;el?.focus({preventScroll:true});el?.scrollIntoView({block:'center'})
 }
 if(a==='play'){
 show('Демонстрация · 15 секунд','<p>Текстовый сценарий без аудио и видеозаписи</p><p id="eframe" aria-live="polite"></p><progress max="15" value="0"></progress>')
 const t=Date.now(),frame=$('#eframe');frame.textContent=Escript[0]
 const timer=setInterval(()=>{let s=(Date.now()-t)/1000;if(!modal.open||!frame.isConnected||s>=15){clearInterval(timer);if(s>=15&&frame.isConnected){frame.textContent='Демонстрация завершена';modal.querySelector('progress').value=15}return}modal.querySelector('progress').value=s;frame.textContent=Escript[Math.floor(s/5)]},250)
 }
})
document.addEventListener('keydown',e=>{
 const b=e.target.closest('.ep [aria-pressed]');if(!b||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return
 e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?3:(EL+(e.key==='ArrowRight'?1:3))%4
 $('.ep [data-ec="level:'+n+'"]').click()
})


const articleTitle='Диета при инфекции Helicobacter pylori', articlePath='/articles/dieta-pri-infektsii-helicobacter-pylori'
let articleStop

const articleNotes=[
['Автор и проверка','Превью, профиль и ссылки на источники помогают оценить, кто подготовил материал и на чём основаны выводы.'],
['Навигация по статье','Оглавление с активным разделом и индикатор чтения помогают быстро вернуться к нужному вопросу.'],
['Практические примеры','Таблица замен и меню на неделю дают повод сохранить статью и вернуться к ней.'],
['Связанные материалы и каталог','Подборки статей и отдельная карточка товара дают заинтересованному читателю следующий шаг.']
].map(([t,d])=>`<div class="factor"><b>${t}</b><p>${d}</p></div>`).join('')
const week=[
['Понедельник','Овсянка с бананом и черникой','Суп с индейкой, хлеб','Запечённая рыба с рисом и кабачком'],
['Вторник','Омлет со шпинатом и тост','Гречка с курицей и морковью','Картофель с творогом и зеленью'],
['Среда','Рисовая каша с грушей','Рыбный суп с овощами, хлеб','Индейка с гречкой и тыквой'],
['Четверг','Творог с ягодами и тост','Курица с картофелем и брокколи','Омлет с овощами и рисом'],
['Пятница','Гречневая каша, яйцо','Суп из чечевицы с хлебом','Треска с картофелем и морковью'],
['Суббота','Йогурт с овсяными хлопьями и грушей','Паста с индейкой и кабачком','Курица с рисом и овощами'],
['Воскресенье','Творожная запеканка с яблоком','Овощной суп с курицей, тост','Рыба с гречкой и цветной капустой']]
function dayHTML(i){
const [name,...meals]=week[i]
return `<h3>${name}</h3>${meals.map((v,j)=>`<div><b>${['Завтрак','Обед','Ужин'][j]}</b><span>${v}</span></div>`).join('')}`
}
function articleHTML(){
const parts=['Что такое H. pylori и как она передаётся','Симптомы инфекции','Зачем менять питание','Основные принципы питания','Что можно есть при H. pylori','Какие продукты ограничить','Таблица продуктов и замен','Питание во время приёма антибиотиков','После окончания лечения','Питание при гастрите и язве','Пример меню на неделю','Частые ошибки','Микрофлора кишечника и лечение','Частые вопросы','Выводы','Источники']
const subs={1:['Когда обратиться к врачу'],3:['Дневник питания'],4:['Мясо и рыба','Овощи и фрукты','Крупы и хлеб','Молочные и кисломолочные продукты','Напитки'],9:['При гастрите','При язвенной болезни']}

const refs=['gastritis-gastropathy/treatment','gastritis-gastropathy/symptoms-causes','peptic-ulcers-stomach-ulcers/eating-diet-nutrition'].map(x=>'https://www.niddk.nih.gov/health-information/digestive-diseases/'+x)

refs.push('https://www.niddk.nih.gov/health-information/digestive-diseases/gastritis-gastropathy/eating-diet-nutrition','https://www.southtees.nhs.uk/resources/what-you-need-to-know-about-antibiotics/','https://www.cdc.gov/c-diff/resources/gut-microbiome.html')
const cite=i=>`<sup><button data-read="ref-${i}" aria-label="Перейти к источнику ${i}">[${i}]</button></sup>`

const jump=(i,t)=>`<button type="button" data-read="${i}">${t}</button>`

const toc=parts.map((t,i)=>`<li>${jump(i,t)}${subs[i]?`<details><summary>Подразделы</summary>${subs[i].map((s,j)=>jump(i+'-'+j,s)).join('')}</details>`:''}</li>`).join('')
const sub=(i,j)=>`<h3 tabindex="-1" data-part="${i}-${j}">${subs[i][j]}</h3>`
const portrait=`<img class="dg-face" src="${pics.doctor}" alt="Иллюстрация профиля вымышленного врача">`
const readMore=(u,t)=>`<a class="dg-more" href="/articles/${u}"><small>Читайте также</small>${t} ↗</a>`

const h=i=>`<h2 tabindex="-1" data-part="${i}">${parts[i]}</h2>`
const popular=[['po-polochkam-printsip-deystviya-daigo','Принцип действия Daigo'],['na-chto-vliyaet-mikroflora-kishechnika','На что влияет микрофлора кишечника'],['daigo-lux-evolyutsiya-metabiotika-s-vekovoy-istoriey','Daigo Lux и история метабиотика'],['sindrom-puteshestvennika-kak-perelety-i-smena-klimata-vliyayut-na-mikrobiom','Синдром путешественника'],['krasota-iznutri-kak-podgotovit-kozhu-k-plyazhnomu-sezonu-za-paru-nedel','Как подготовить кожу к пляжному сезону']]
return `<article class="dg-article">
<nav aria-label="Хлебные крошки"><a href="#home">Главная</a> / <a href="https://daigo.ru/articles">Статьи</a> / Здоровье желудка</nav>
<h1>${articleTitle}</h1>

<div class="dg-by">${portrait}<div><small>Автор адаптации · демонстрационный профиль</small><strong>Анна Александровна Иванова</strong>Гастроэнтеролог, к. м. н. · Стаж 15 лет</div>${jump('author','Об авторе ↓')}</div>
<div class="dg-meta"><time datetime="2023-12-19">Оригинал Daigo · 19.12.2023</time><span>Макет обновлён 23.12.2026</span><span id="dg-time"></span><span>Медицинская проверка не проводилась</span></div>

<div class="dg-grid"><div>
<img class="dg-cover" src="${pics.hero}" alt="Helicobacter pylori под увеличением" width="840" height="560">
<details class="dg-index" open><summary>Вы узнаете</summary><ol>${toc}</ol></details>
<div class="dg-tools">${jump('comments','Комментарии')}<button data-copy>Поделиться ↗</button></div>
<div class="dg-text">
<div class="dg-note"><h3>Коротко о главном</h3>Питание может помочь вам чувствовать себя комфортнее, но диетой избавиться от H. pylori нельзя. Лечение назначает врач. Даже при язвенной болезни нет универсального списка запрещённых продуктов. ${cite(1)} ${cite(3)}</div>
<p>После положительного теста на хеликобактер часто возникает вопрос, что теперь можно есть. Стоит ли отказываться от утреннего кофе, готовить всё на пару и переходить на каши? Разберём, как отделить личную реакцию на еду от признаков инфекции.</p>
${h(0)}
<p><i>Helicobacter pylori</i> — бактерия, которая может жить в слизистой оболочке желудка и вызывать её воспаление. Точные пути передачи ещё изучают. Возможны заражение при контакте со слюной инфицированного человека и передача через загрязнённую пищу или воду. ${cite(2)}</p>
${h(1)}
<p>У многих людей гастрит протекает без заметных симптомов. Иногда возникают боль или жжение в верхней части живота, тошнота, раннее насыщение или тяжесть после еды. По одним ощущениям определить причину нельзя. Обсудите с врачом, нужно ли обследование. ${cite(2)}</p>

${sub(1,0)}
<p>Если боль возвращается или вы стали есть меньше из-за тошноты, запишитесь на приём. Вспомните, когда появились жалобы, и возьмите список лекарств.</p>

<div class="dg-alert"><strong>Когда нужна срочная помощь</strong><p>Рвота с кровью или содержимым, похожим на кофейную гущу, а также чёрный дегтеобразный стул могут указывать на кровотечение. Немедленно обратитесь за экстренной медицинской помощью. ${cite(2)}</p></div>
${h(2)}

<p>У питания и лечения разные задачи. С помощью врача вы подбираете лечение инфекции. А при выборе обеда можно ориентироваться на более простой вопрос — удаётся ли вам поесть без неприятных ощущений и сохранить разнообразие рациона? ${cite(1)} ${cite(3)}</p>
<div class="dg-expert">${portrait}<div><small>Мнение эксперта · пример для макета</small><p>«Сначала я бы спросила, что именно беспокоит после еды. Тяжесть после большой порции и дискомфорт после конкретного продукта — разные наблюдения. Их полезно записать отдельно».</p><b>Анна Иванова</b> · вымышленный специалист</div></div>
${h(3)}

<p>Если привычная еда не вызывает неприятных ощущений, обсудите с врачом, есть ли причины менять рацион. Когда дискомфорт возникает после еды, полезно начать с наблюдений.</p>
<ol><li>Отмечайте размер порции и время появления симптомов.</li><li>Меняйте по одному условию. Например, попробуйте уменьшить порцию, сохранив состав блюда.</li><li>Уточните у врача или фармацевта, как совмещать назначенные препараты с едой и напитками.</li></ol>
${sub(3,0)}
<p>Запишите, что вы ели и как чувствовали себя после. Конкретную запись легче обсудить на приёме, чем общее впечатление о том, что «вся еда вызывает тяжесть».</p>
<blockquote>В 13:00 съел тарелку супа и бутерброд. Через полчаса появилась тяжесть. Вчера после такого же супа без бутерброда дискомфорта не было.</blockquote>
<p>Это пример записи. По одному совпадению нельзя установить, какой именно продукт вызвал дискомфорт.</p>

${h(4)}
<p>Ниже — идеи для привычного рациона взрослого человека. При аллергии, непереносимости или назначенной лечебной диете выбирайте подходящие вам варианты.</p>
${sub(4,0)}<p>Для обеда подойдут привычные курица, индейка или рыба. Если тяжесть возникает после жареного блюда, попробуйте запечь тот же продукт и подать соус отдельно.</p>
<figure><img src="${pics.plate}" alt="Белая рыба с рисом, морковью и кабачками"><figcaption>Пример ужина на понедельник. Рис можно заменить картофелем или гречкой.</figcaption></figure>
${sub(4,1)}<p>Кабачок, морковь и тыква подходят для запекания или тушения. Если сырые яблоки вызывают дискомфорт, попробуйте печёное яблоко. Привычные свежие овощи можно оставить, если вы хорошо их переносите.</p>
${sub(4,2)}<p>Для завтрака удобно чередовать овсянку с гречкой или тостом. Из одной порции отварного риса можно приготовить гарнир, а остаток добавить в суп.</p>
${sub(4,3)}<p>Если вам подходят молочные продукты, можно выбрать творог или натуральный йогурт. В период лечения проверьте инструкцию к каждому препарату и уточните совместимость с молочными продуктами у фармацевта. ${cite(5)}</p>
${sub(4,4)}<p>Вода — простой вариант к еде. Если замечаете неприятные ощущения после кофе, запишите крепость напитка, объём и пили ли вы его натощак.</p>
${h(5)}

<p>Кофе, шоколад, цитрусовые и специи часто попадают в списки запретов. Сам по себе положительный тест не означает, что придётся исключить всё сразу. Если после конкретного напитка или блюда симптомы повторяются, отметьте это в дневнике и обсудите с врачом. ${cite(3)}</p>

${h(6)}
<p>В каждой строке показано, как изменить одно блюдо, сохранив остальные привычки. Это варианты для сравнения по самочувствию.</p>
<table><thead><tr><th>Группа</th><th>Если не подходит</th><th>Что попробовать</th></tr></thead><tbody>${[['Мясо','Жареная курица','Запечённая индейка'],['Овощи','Сырая морковь','Морковь на пару'],['Фрукты','Кислое яблоко','Спелая груша'],['Крупы','Гранола','Овсяная каша'],['Молоко','Обычное молоко при непереносимости лактозы','Безлактозное молоко'],['Напитки','Газировка','Вода без газа']].map(([a,b,c])=>`<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table>
${h(7)}
<p>Для одних антибиотиков важен приём натощак, для других — вместе с пищей. Даже если врач назначил несколько препаратов одновременно, правила для них могут различаться. ${cite(5)}</p>
<div class="dg-note"><strong>Полезный совет</strong><p>Составьте расписание вместе с фармацевтом. Для каждого лекарства запишите время, связь с едой и чем запивать. Если завтрак в выходные позже обычного, уточните, как поступить в этот день.</p></div>
${h(8)}
<p>Вернитесь к дневнику питания. Какие продукты вы убрали из-за симптомов, а какие — просто на всякий случай? Обсудите с врачом, какие ограничения ещё нужны. Отдельно согласуйте дату контрольного исследования. Исчезновение боли само по себе не подтверждает, что инфекция устранена. ${cite(1)}</p>
${h(9)}
${sub(9,0)}<p>Питание редко бывает основной причиной гастрита. При гастрите, связанном с H. pylori, иногда нарушается усвоение железа. Если у вас уже выявили анемию, расскажите об этом врачу. ${cite(4)}</p>
${sub(9,1)}<p>Универсальной лечебной диеты при язве нет. Если врач уже рекомендовал вам конкретный режим питания, особенно после осложнений, следуйте этому плану. ${cite(3)}</p>
${h(10)}
<p>Выберите день, чтобы посмотреть три примера блюд. Размер порций, перекусы и напитки зависят от ваших потребностей. Меню иллюстративное и не заменяет индивидуальный план питания.</p>
<div class="dg-week"><div role="group" aria-label="День недели">${week.map(([d],i)=>`<button aria-label="${d}" data-day="${i}" aria-pressed="${i===0}">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]}</button>`).join('')}</div><div class="dg-meals" aria-live="polite">${dayHTML(0)}</div></div>
<figure><img src="${pics.bowl}" alt="Овсяная каша с ягодами и ломтиками банана"><figcaption>Вариант завтрака. Добавки к каше выбирайте с учётом переносимости и аллергий.</figcaption></figure>
${h(11)}
<ul><li><b>Убирать сразу несколько групп продуктов.</b> В таком случае трудно понять, какое изменение повлияло на самочувствие.</li><li><b>Привязывать все лекарства к завтраку.</b> Сначала проверьте назначение и инструкцию для каждого средства. ${cite(5)}</li><li><b>Оценивать лечение только по аппетиту.</b> Заранее обсудите контрольный тест. ${cite(1)}</li></ul>
${h(12)}
<p>Антибиотики могут изменить состав кишечной микрофлоры. Если во время курса или после него появилась диарея, свяжитесь с врачом и сообщите, какие препараты вы принимали. ${cite(6)}</p>
${readMore(...popular[1])}
<div class="dg-item"><img src="${pics[100]}" alt="Daigo 5 мл"><div><small>Из каталога Daigo</small><h3>Daigo 5 мл</h3>Метабиотик в порционных саше · 30 × 5 мл<p><b>${products[0][2].toLocaleString('ru-RU')} ₽</b> <a href="#product/0">Подробнее →</a></p><small>БАД. Не является лекарственным средством.</small></div></div>
${h(13)}

${[['Можно ли вылечить инфекцию питанием?','Нет. Для устранения бактерии врач подбирает комбинацию лекарств, в которую входят антибиотики. '+cite(1)],['Нужна ли специальная диета при язве?','Универсальная диета для лечения язвы не рекомендована. Индивидуальные ограничения зависят от вашего состояния. '+cite(3)],['Как понять, что лечение помогло?','Даже если дискомфорт прошёл, обсудите контрольный тест с врачом. Обычно его проводят не раньше чем через четыре недели после окончания лечения. '+cite(1)]].map(([t,d])=>`<details><summary>${t}</summary><p>${d}</p></details>`).join('')}

${h(14)}
<ol><li>Питание помогает организовать повседневный рацион, а лечение инфекции подбирает врач.</li><li>Отмечайте повторяющиеся симптомы и меняйте по одному условию.</li><li>Проверьте правила приёма каждого лекарства.</li><li>Согласуйте контрольный тест после лечения.</li></ol>
${h(15)}
<ol class="dg-refs">${refs.map((u,i)=>`<li tabindex="-1" data-part="ref-${i+1}"><a href="${u}">${['NIDDK · Лечение гастрита и гастропатии','NIDDK · Симптомы и причины гастрита','NIDDK · Питание при язвенной болезни','NIDDK · Питание при гастрите','NHS · Как принимать антибиотики','CDC · Антибиотики и микрофлора кишечника'][i]} ↗</a></li>`).join('')}</ol>
<p><a href="https://daigo.ru${articlePath}">Оригинал статьи Daigo ↗</a> · Материал носит справочный характер и не заменяет консультацию врача.</p>
</div></div>

<aside><div class="dg-goods"><h3>Продукты Daigo</h3>${[0,1,2].map(i=>`<a href="#product/${i}"><img src="${pics[100+i]||pics[products[i][1]]}" alt=""><span>${products[i][0]}<small>${products[i][2].toLocaleString('ru-RU')} ₽</small></span></a>`).join('')}<small>БАД. Не является лекарственным средством.</small></div>
<div class="dg-side"><h3>Оглавление</h3><div class="dg-track"><div></div></div><ol>${toc}</ol>${jump('top','↑ К началу статьи')}</div></aside></div>

</div>
<div class="dg-bottom dg-text">
<div class="dg-author" tabindex="-1" data-part="author">${portrait}<div><small>Об авторе · вымышленный профиль для макета</small><h3>Анна Александровна Иванова</h3>Гастроэнтеролог, кандидат медицинских наук · Стаж 15 лет
<p>Ведёт приём взрослых в учебном центре «Пример». Специализируется на заболеваниях желудка и вопросах питания во время лечения.</p>
<button data-bio>Профиль автора ↗</button> <button data-posts>Все статьи автора →</button>
<p><b>Медицинский рецензент</b> · не назначен<br>Дата проверки отсутствует. Портрет создан с помощью ИИ.</p></div></div>
<div class="dg-tags">${['Питание','Микрофлора','Здоровье ЖКТ'].map((t,i)=>`<button data-tag="${i}">${t}</button>`).join('')}</div>

<div class="dg-tools"><strong>Статья полезна?</strong><button data-rate>Да</button><button data-rate>Нет</button><button data-copy>Поделиться ↗</button></div>
<h2 tabindex="-1" data-part="comments">Комментарии</h2>
<p>Демонстрация формы. Текст виден только вам до ухода со страницы. Не указывайте личные данные.</p><div class="dg-comments" aria-live="polite"></div><textarea maxlength="1200" aria-label="Комментарий" placeholder="Напишите комментарий"></textarea><div class="dg-tools"><button data-comment>Добавить комментарий</button></div><a href="https://daigo.ru${articlePath}">Открыть публикацию ↗</a>
<h2>Рекомендации для вас</h2>${readMore("chto-takoe-metabiotiki","Что такое метабиотики")}<h2>Пять популярных статей</h2><ol>${popular.map(([u,t])=>`<li><a href="/articles/${u}">${t}</a></li>`).join('')}</ol>
</div></article>`
}
function setupArticle(){
const root=$('.dg-article'),side=$('.dg-side'),toc=$('.dg-index'),heads=q('.dg-grid .dg-text h2[data-part]')
let last=''
$('#dg-time').textContent=Math.ceil($('.dg-text').textContent.trim().split(/\s+/).length/190)+' мин чтения'
const ac=new AbortController()
articleStop=()=>{ac.abort();articleStop=null}
const offset=()=>$('#bar').getBoundingClientRect().height+22
function sync(){
 const y=offset()
 root.style.setProperty('--pin',y+'px')
 side.classList.toggle('dg-on',toc.getBoundingClientRect().bottom<=y)
 const active=Math.max(0,heads.findLastIndex(h=>h.getBoundingClientRect().top<=y+40))
 
 const current=q('h2[data-part],h3[data-part],div[data-ef][data-part]',$('.dg-text')).filter(h=>h.getBoundingClientRect().top<=y+40).pop()?.dataset.part||'0'
 if(last!==current&&side.clientHeight){
 last=current
 for(let a of q('li>button',side)){
 const group=a.nextElementSibling
 if(group)group.open=+a.dataset.read===active
 a.setAttribute('aria-current',+a.dataset.read===active?'location':'false')
 }
 for(let a of q('details button',side))a.setAttribute('aria-current',a.dataset.read===current?'location':'false')
 const btn=side.querySelector('[data-read="'+current+'"]'), list=side.querySelector('ol')
 if(btn)list.scrollTop+=btn.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientHeight*.35
 }
 const r=$('.dg-text').getBoundingClientRect()
 $('.dg-track div').style.width=Math.min(100,Math.max(0,(y-r.top)/(r.height-innerHeight+y)*100))+'%'
}
for(let event of ['scroll','resize'])window.addEventListener(event,sync,{passive:true,signal:ac.signal})
toc.addEventListener('toggle',sync)
root.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return
 
 if(b.hasAttribute('data-day')){
 for(let d of q('[data-day]',root))d.setAttribute('aria-pressed',String(d===b))
 $('.dg-meals').innerHTML=dayHTML(+b.dataset.day)
 }
 if(b.hasAttribute('data-bio'))show('Анна Иванова','<b>Демонстрационный профиль</b><p>Образование — лечебное дело, ординатура по гастроэнтерологии. Стаж 15 лет, кандидат медицинских наук.</p><p>В учебном центре «Пример» консультирует взрослых по вопросам питания и ведёт занятия для пациентов с заболеваниями желудка.</p><small>Биография и портрет вымышлены. Медицинская рецензия не проводилась.</small>')
 if(b.hasAttribute('data-posts'))show('Статьи автора','<p>Пример списка публикаций</p><button data-back-article>Диета при инфекции Helicobacter pylori ↑</button>')
 if(b.hasAttribute('data-posts'))$('[data-back-article]').onclick=()=>{modal.close();scrollTo(0,0)}
 if(b.hasAttribute('data-tag')){
 const links=[['na-chto-vliyaet-mikroflora-kishechnika','Как работает микрофлора кишечника'],['chto-takoe-metabiotiki','Что такое метабиотики'],['sindrom-puteshestvennika-kak-perelety-i-smena-klimata-vliyayut-na-mikrobiom','Синдром путешественника']]
 show(b.textContent,'<button data-back-article>Диета при инфекции Helicobacter pylori ↑</button>'+[[0],[0,1],[2,0]][+b.dataset.tag].map(i=>'<a target="_blank" rel="noopener" href="https://daigo.ru/articles/'+links[i][0]+'">'+links[i][1]+' ↗</a>').join(''))
 $('[data-back-article]').onclick=()=>{modal.close();scrollTo(0,0)}
 }
 if(b.hasAttribute('data-read')){
 const t=b.dataset.read==='top'?root:$('[data-part="'+b.dataset.read+'"]')
 t.focus({preventScroll:true});window.scrollBy(0,t.getBoundingClientRect().top-offset());sync()
 }
 if(b.hasAttribute('data-comment')){
 const field=root.querySelector('textarea')
 if(!field.value.trim()){field.focus();return}
 const note=document.createElement('blockquote')
 note.textContent=field.value.trim()
 root.querySelector('.dg-comments').append(note)
 field.value=''
 }
 if(b.hasAttribute('data-copy')){
 const u=location.protocol==='file:'?'https://daigo.ru'+articlePath:location.href
 try{await navigator.clipboard.writeText(u);toast(location.protocol==='file:'?'Ссылка на оригинал скопирована':'Ссылка скопирована')}catch{prompt('Ссылка на статью',u)}
 }
 if(b.hasAttribute('data-rate')){
 for(let v of q('[data-rate]'))v.setAttribute('aria-pressed',String(v===b))
 toast('Оценка отмечена только в прототипе')
 }
})
sync()
}


const $=s=>document.querySelector(s),site='https://daigo.ru/',sheet='https://docs.google.com/spreadsheets/d/1x92h5yQstabShL4yIbHkha0_6gATbVo-nRfbqEZj_zU/edit#gid=0&range=A',pages={article:articleTitle,global:'Шапка и подвал',home:'Главная',catalog:'Каталог',product:'Карточка товара',buy:'Где купить'},paths={arrow:'M5 12h14m-6-6 6 6-6 6',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',cart:'M2 3h3l3 13h11l3-10H6 M10 20a1 1 0 1 0 0 .1 M18 20a1 1 0 1 0 0 .1',phone:'M6 3H4Q1 4 4 11Q8 20 18 21Q21 21 21 17L16 14L13 16Q9 14 8 10L10 8L7 3Z',box:'M2 7l10-5 10 5v11l-10 5-10-5Z M2 7l10 5 10-5M12 12v11M7 5l10 5',user:'M12 3a4 4 0 1 0 .1 0 M3 21v-2a9 6 0 0 1 18 0v2Z',check:'M4 13l5 5L21 5',list:'M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1',info:'M12 2a10 10 0 1 0 .01 0M12 11v6M12 7v.5',telegram:'M2 10L22 3l-4 18-7-6-4 3v-5l10-6-8 7',pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0q0 5-8 13M12 6a3 3 0 1 0 .1 0'}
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
const modal=$('dialog'),show=(title,body,wide=false)=>{modal.className=wide?'wide':'';modal.innerHTML=`<div class="between top"><h2>${title}</h2><button aria-label="Закрыть" data-do="close">×</button></div><div class="stack">${body}</div>`;if(!modal.open)modal.showModal();modal.scrollTop=0},toast=t=>{clearTimeout(timer);$('#toast').textContent=t;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,2800)},opt=t=>all?t:'',factor=([n,t,b,r,k])=>`<div class="factor ${r?'':'opt'}">${ext(sheet+n+':Q'+n,`<small>${pages[k]} · ${r?'Рекомендовано':'По желанию'} · № ${n} ↗</small>`)}<b>${t}</b><p>${b}</p>${btn('Показать на сайте →','jump:'+n,'small link')}</div>`,explain=()=>{let a=KF.filter(x=>(x[4]=='global'||x[4]==page)&&(all||x[3])&&!(page=='product'&&((id>1&&x[0]==131)||(id>2&&[206,207,210].includes(x[0])||id>=8&&x[0]==141))));return `<details class="explain"><summary>${icon('info')}Что добавлено на странице <span class="num">${a.length} КФ${page==="article"?" + 4 блока":""}</span></summary><div class="factors">${page==="article"?articleNotes:""}${a.sort((x,y)=>(x[4]=='global')-(y[4]=='global')).map(factor).join('')}</div></details>`}
function header(){
let n=cart.reduce((s,c)=>s+c.qty,0)
return `<div class="tool"><div class="wrap between"><b>Прототип Daigo</b><div class="modes" role="group" aria-label="Режим прототипа">${[false,true].map(x=>`<button class="mode" data-do="mode:${+x}" aria-pressed="${all==x}">${all==x?icon('check'):''}${x?'Показать все КФ':'Показать только рекомендованные КФ'}</button>`).join('')}</div>${btn('Все 36 факторов ↗','list','link')}</div></div>
<div class="promo">5% СКИДКА НА ПЕРВЫЙ ЗАКАЗ ${btn('ПРИМЕНИТЬ WELCOME5','promo','')}</div>
<header class="wrap"><div class="between head"><div class="row">${link('home',img('logo','Daigo')+'<small>С 1914 г. заботимся о вашем здоровье</small>','brand')}${link('catalog',icon('grid')+'Каталог','btn')}</div><div class="row">${opt(btn(icon('telegram')+'<span> Telegram</span>','chat','extra link'))}<a class="phone" aria-label="Позвонить" href="tel:${all?'+78005552043':'+74994723125'}">${icon('phone')} <span>${all?'8 (800) 555-20-43':'8 (499) 472-31-25'}</span></a>${btn(icon('box')+'Заказы','orders','icon hide')}${btn(icon('cart')+'Корзина'+(n?' · '+n:''),'cart','icon')}${btn(icon('user')+'Профиль','profile','icon hide')}</div></div>
<nav>${ext('akcii','↗ Акции')}${link('home','Главная')}${link('product','Daigo 5 мл')}${link('buy','Где купить','link')}${ext('about','О нас')}${link('article','Статьи')}${ext('researches','Исследования')}${ext('otzyvy','Отзывы')}${ext('faq','Частые вопросы')}${ext('contacts','Контакты')}</nav>${opt('<a class="mobilePhone" href="tel:+78005552043">8 (800) 555-20-43</a>')}</header>`}
function card(i){let listing=page=="catalog";let [t,p,v,d,h]=products[i];return `<article class="card">${link('product/'+i,img(p,t,'pic')+`<h3>${t}</h3>`)}<span class="muted">${d}</span>${listing?opt(`<p class="link">${h}</p>`):""}<div class="between"><strong>${rub(v)}</strong>${btn('В корзину','add:'+i)}</div>${listing?opt(link('buy/'+i,'Купить у продавца ↗','link')):''}</article>`}
const grid=arr=>`<div class="grid">${arr.map(card).join('')}</div>`,crumb=t=>`<div class="crumb">${link('home','Главная')}　/　${t}</div>`
function packs(i){return i==0?[[1,14900],[3,42000],[9,122031],[18,236016],[36,455940]]:i==1?[[1,27900],[3,78900],[6,153000]]:[[1,products[i][2]]]}
function buy(){let name=products[id][0];return crumb('Где купить')+`<h1>Где купить Daigo</h1><div class="panel tint space between"><div class="row">${img(products[id][1],name,'mini')}<div><small>Официальный магазин</small><h3>${name}</h3><p>${rub(products[id][2])}</p></div></div><div class="row flow">${link('product/'+id,'К товару →','link')}${btn('В корзину','add:'+id)}</div></div>
<div class="section"><h2>Аптечные сети</h2>${opt(`<div class="row flow chips">${['Москва','Санкт-Петербург','Самара'].map((x,i)=>btn(x,'city:'+i,'chip '+(city==i?'active':''))).join('')}</div><p>Пример подбора по городу. Уточните адрес и наличие выбранной упаковки у продавца.</p>`)}
<div class="two space">${[['Аптеки 36,6','https://366.ru/search/?text=daigo'],['Планета Здоровья','https://planetazdorovo.ru/']].filter((x,i)=>!all||!city||i==1).map(([t,url])=>`<div class="panel stack"><h3>${t}</h3><p>${all?['Москва','Санкт-Петербург','Самара'][city]+' · ':''}${name}</p>${ext(url,'Проверить у продавца ↗','link')}${opt(ext('https://yandex.ru/maps/?text='+encodeURIComponent(['Москва','Санкт-Петербург','Самара'][city]+' '+t),'Найти точки на карте ↗','link'))}</div>`).join('')}</div></div>
${opt(`<section class="section"><h2>Маркетплейсы</h2><p>Поиск по названию товара. Перед заказом проверьте продавца.</p><div class="row flow space">${ext('https://www.ozon.ru/search/?text='+encodeURIComponent(name),'Ozon ↗','btn light')}${ext('https://market.yandex.ru/search?text='+encodeURIComponent(name),'Яндекс Маркет ↗','btn light')}</div></section>`)}`}


let activeKey='',category=0,more=false,filter=new Set(),promoClosed=false,cookieClosed=false

const pagekeys=['product','ten','lux','lotion','shampoo','dent','joint','derm','tamotsu','omega','ritual','reserve',...Array.from({length:13},(_,i)=>'item'+i)],catkeys=['catalog','gut','skin','teeth','bone','brain'],q=(s,e=document)=>[...e.querySelectorAll(s)],blobify=s=>s.replace(/res:(\d+)/g,(m,i)=>assets[i])
let slugs=pagekeys.map(k=>db.routes[k].split('/').pop()),indexOf=a=>slugs.indexOf(a?.getAttribute('href')?.split('/').pop()),jump=n=>`data-k="${n}"`,wrap=(s,cl='',extra=false)=>`<div class="kf ${cl}" ${extra?'data-extra':''}>${s}</div>`,put=(el,where,s,cl='',extra=false)=>el?.insertAdjacentHTML(where,wrap(s,cl,extra)),bar=()=>{$('#bar').innerHTML=header().split('<div class="promo">')[0]+Epanel();document.body.classList.toggle('expanded',all)}
const orig=(slug)=>db.details[slug]||{}
for(let n=8;n<slugs.length;n++){let d=orig(slugs[n]);products[n]=[d.name||slugs[n],100+n,d.price,'','',''+slugs[n]]}
function initPictures(){let catalogDoc=new DOMParser().parseFromString(blobify(db.pages.catalog.body),'text/html')
for(let a of q('article>a[href]',catalogDoc)){let i=indexOf(a);if(i<0)continue;let im=a.parentNode.querySelector('img');if(im)pics[100+i]=im.src}
}
const nativeToLocal=Object.fromEntries([...pagekeys.map((k,i)=>['/'+db.routes[k],'product/'+i]),...catkeys.map((k,i)=>['/'+db.routes[k],'catalog/'+i]),['/','home']])
nativeToLocal['/articles']=nativeToLocal[articlePath]='article'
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
articleStop?.();if(page=='article'){$('main').innerHTML=articleHTML();Earticle();Ehighlight()}else if(Object.hasOwn(Eroutes,page))$('main').innerHTML=Epage()
enhance();if(page=='article')setupArticle();countCart();document.body.classList.toggle('is-catalog',page=='catalog')
document.title='Daigo · '+(page=='product'?products[id][0]:Eroutes[page]||pages[page])
}
function route(){
modal.close();let [k,num]=location.hash.slice(1).split('?')[0].split('/');const prev=page
if(page==='article')Epos=Eanchor()
if(k==='article'||Object.hasOwn(Eroutes,k))Epick()
Erole=Object.hasOwn(Ea,num)?num:'author'
page=Object.hasOwn(Eroutes,k)?k:['home','catalog','product','buy','article'].includes(k)?k:'home';id=(page=='product'||page=='buy')&&products[+num]?+num:0;category=page=='catalog'&&catkeys[+num]?+num:0;kind=0;pack=0;more=false;filter.clear();render();scrollTo(0,0);if(page==='article'&&(Object.hasOwn(Eroutes,prev)||prev==='article'))Erestore(Epos);if(Eanswers){Eanswers=false;$('[data-ef=ask]')?.scrollIntoView({block:'center'})}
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
if(txt=='Перейти к статьям')location.hash='article'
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
if('scrollRestoration' in history)history.scrollRestoration='manual';window.addEventListener('hashchange',navigate);await navigate()





})().catch(failure);
