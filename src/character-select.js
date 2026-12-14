import { CHARACTERS, GAME_WARDROBE } from './core/character-roster.js';
import './character-select.css';

const STORAGE_KEY='motion-arcade-profiles-v1';
const safeRead=()=>{try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]')}catch{return []}};
const safeWrite=value=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(value))}catch{}};

export function mountCharacterSelect({games=[]}={}) {
  let profiles=safeRead().filter(p=>p&&typeof p.name==='string'&&CHARACTERS.some(c=>c.id===p.characterId));
  let activeGame=0, editingIndex=-1;
  const host=document.createElement('section');
  host.className='character-hub';
  host.id='characterHub';
  host.innerHTML=`
    <div class="character-hub-head">
      <div><span class="character-kicker">YOUR FIGHTERS • YOUR IDENTITY</span><h2>شما کدام هستید؟</h2><p>بازیکن‌ها را بساز و شخصیتت را در تمام بازی‌ها همراه خودت داشته باش.</p></div>
      <button class="character-add" type="button" id="addArcadePlayer"><span>＋</span><b>افزودن بازیکن</b></button>
    </div>
    <div class="character-profile-list" id="characterProfileList"></div>
    <div class="character-wardrobe" id="characterWardrobe"><span>لباس این بازی</span><strong>ابتدا یک بازی را انتخاب کن</strong></div>
  `;
  const hero=document.querySelector('.hero');
  hero?.after(host);
  const profileList=host.querySelector('#characterProfileList');
  const wardrobe=host.querySelector('#characterWardrobe');

  const render=()=>{
    profileList.innerHTML=profiles.length?profiles.map((p,i)=>{
      const c=CHARACTERS.find(x=>x.id===p.characterId);
      return `<article class="character-profile" style="--fighter-a:${c.a};--fighter-b:${c.b}">
        <div class="fighter-avatar"><span>${c.mark}</span></div>
        <div class="fighter-details"><strong>${escapeHtml(p.name)}</strong><small>${c.name} • ${c.role}</small><em>قدرت: ${c.power}</em></div>
        <button class="character-edit" type="button" data-edit="${i}">تغییر شخصیت</button>
        <button class="character-remove" type="button" data-remove="${i}" aria-label="حذف بازیکن">×</button>
      </article>`;
    }).join(''):'<div class="character-empty">هنوز بازیکنی اضافه نشده؛ با دکمه + اولین بازیکن را بساز.</div>';
    profileList.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEditor(Number(b.dataset.edit)));
    profileList.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{profiles.splice(Number(b.dataset.remove),1);safeWrite(profiles);render()});
    safeWrite(profiles);
  };
  const openEditor=index=>{
    editingIndex=Number.isInteger(index)?index:-1;
    const current=editingIndex>=0?profiles[editingIndex]:null;
    const modal=document.createElement('div');
    modal.className='character-modal';
    modal.innerHTML=`
      <section class="character-modal-card" role="dialog" aria-modal="true" aria-labelledby="fighterModalTitle">
        <button class="character-close" type="button" aria-label="بستن">×</button>
        <span class="character-kicker">CREATE YOUR PLAYER</span><h2 id="fighterModalTitle">${current?'ویرایش بازیکن':'بازیکن جدید'}</h2>
        <label for="fighterName">اسم بازیکن را بنویس</label>
        <input id="fighterName" maxlength="18" autocomplete="off" placeholder="مثلاً امیر" value="${current?escapeAttr(current.name):''}">
        <p class="character-prompt">حالا شخصیتت را از بین ۳۰ مبارز انتخاب کن:</p>
        <div class="character-picker">${CHARACTERS.map(c=>`<button type="button" class="character-option ${current?.characterId===c.id?'selected':''}" data-character="${c.id}" style="--fighter-a:${c.a};--fighter-b:${c.b}"><span>${c.mark}</span><b>${c.name}</b><small>${c.role}</small></button>`).join('')}</div>
        <p class="character-error" aria-live="polite"></p>
        <button class="character-save" type="button">ذخیره بازیکن</button>
      </section>`;
    document.body.appendChild(modal);
    let chosen=current?.characterId||'aria';
    const close=()=>modal.remove();
    modal.querySelector('.character-close').onclick=close;
    modal.addEventListener('click',e=>{if(e.target===modal)close()});
    modal.querySelectorAll('[data-character]').forEach(b=>b.onclick=()=>{
      chosen=b.dataset.character;
      modal.querySelectorAll('[data-character]').forEach(x=>x.classList.toggle('selected',x===b));
    });
    modal.querySelector('.character-save').onclick=()=>{
      const name=modal.querySelector('#fighterName').value.trim();
      if(!name){modal.querySelector('.character-error').textContent='اول اسم بازیکن را وارد کن.';return}
      const profile={name,characterId:chosen};
      if(editingIndex>=0)profiles[editingIndex]=profile;else profiles.push(profile);
      safeWrite(profiles);render();close();
    };
    modal.querySelector('#fighterName').focus();
  };
  host.querySelector('#addArcadePlayer').onclick=()=>openEditor(-1);
  render();
  return {
    setGame(index){
      activeGame=index;
      wardrobe.innerHTML=`<span>لباس اختصاصی ${escapeHtml(games[index]?.[1]||'بازی')}</span><strong>${escapeHtml(GAME_WARDROBE[index]||'لباس متناسب با بازی')}</strong>`;
      host.dataset.activeGame=String(activeGame);
    },
    getProfiles:()=>profiles.map(p=>({...p,character:CHARACTERS.find(c=>c.id===p.characterId)})),
    openEditor
  };
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function escapeAttr(value){return escapeHtml(value)}
