'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const arrival = $('#arrival'), departure = $('#departure');
const iso = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
arrival.min = iso(new Date());arrival.value = arrival.min;
function syncDeparture(){if(!arrival.value)return;const next=new Date(arrival.value+'T12:00:00');next.setDate(next.getDate()+1);departure.min=iso(next);departure.setCustomValidity('');if(!departure.value||departure.value<departure.min)departure.value=departure.min;}
syncDeparture();arrival.addEventListener('change',syncDeparture);
$('#bookingForm').addEventListener('submit',event=>{event.preventDefault();if(!event.currentTarget.reportValidity())return;if(departure.value<=arrival.value){departure.setCustomValidity('Выезд должен быть позже заезда.');departure.reportValidity();return;}const status=$('#bookingStatus');status.hidden=false;status.textContent='Открывается бронирование на сайте отеля. Укажите даты и гостей повторно.';window.open('https://domodedovo.maximahotels.ru/booking/','_blank','noopener,noreferrer');});
departure.addEventListener('input',()=>departure.setCustomValidity(''));
$('#notesToggle').addEventListener('click',event=>{const hidden=document.body.classList.toggle('notes-hidden');event.currentTarget.textContent=hidden?'Показать пояснения SEO / UX':'Скрыть пояснения SEO / UX';event.currentTarget.setAttribute('aria-pressed',String(hidden));});
function filterRooms(filter){$$('[data-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===filter)));let count=0;$$('.room-card').forEach(card=>{const show=filter==='all'||(filter==='featured'?card.dataset.featured==='true':card.dataset.group===filter);card.hidden=!show;if(show)count++;});$('#roomCount').textContent=`${count} ${count===1?'категория':count<5?'категории':'категорий'}`;}
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>filterRooms(button.dataset.filter)));
$$('[data-filter-shortcut]').forEach(button=>button.addEventListener('click',()=>{filterRooms(button.dataset.filterShortcut);$('#rooms').scrollIntoView({behavior:'smooth'});}));
$$('[data-room]').forEach(button=>button.addEventListener('click',()=>{const selected=$('#selectedRoom');selected.hidden=false;selected.textContent=`Ваш выбор: ${button.dataset.room}`;$('#booking').scrollIntoView({behavior:'smooth',block:'center'});arrival.focus({preventScroll:true});}));
$$('[data-route]').forEach(button=>button.addEventListener('click',()=>{$$('[data-route]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));$$('.route-panel').forEach(panel=>panel.hidden=panel.id!==`route-${button.dataset.route}`);}));
const menu=$('#mobileMenu'),menuToggle=$('#menuToggle');
function closeMenu(){menu.hidden=true;menuToggle.setAttribute('aria-expanded','false');menuToggle.setAttribute('aria-label','Открыть меню');}
menuToggle.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;menuToggle.setAttribute('aria-expanded',String(open));menuToggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');});
menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});matchMedia('(min-width:901px)').addEventListener('change',e=>{if(e.matches)closeMenu();});
const dialog=$('#photoDialog');
$$('[data-photo]').forEach(button=>button.addEventListener('click',()=>{$('#dialogImage').src=`assets/images/${button.dataset.photo}`;$('#dialogImage').alt=button.dataset.caption;$('#dialogCaption').textContent=button.dataset.caption;dialog.showModal();}));
$('.dialog-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{$('#mobileCta').hidden=entry.isIntersecting;},{threshold:0}).observe($('#booking'));
