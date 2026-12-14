import { CHARACTERS, GAME_WARDROBE } from './core/character-roster.js';
import { characterPortrait } from './core/character-portrait.js';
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
  const topbar=document.querySelector('.topbar');
  const hero=document.querySelector('.hero');
  if(topbar)topbar.after(host);else hero?.before(host);
  const profileList=host.querySelector('#characterProfileList');
  const wardrobe=host.querySelector('#characterWardrobe');

  const render=()=>{
    profileList.innerHTML=profiles.length?profiles.map((p,i)=>{
      const c=CHARACTERS.find(x=>x.id===p.characterId);
      return `<article class="character-profile" style="--fighter-a:${c.a};--fighter-b:${c.b}">
        <div class="fighter-avatar"><img src="${characterPortrait(c)}" alt="${escapeAttr(c.name)}"></div>
        <div class="fighter-details"><strong>${escapeHtml(p.name)}</strong><small>${c.name} • ${c.role}</small><em>شخصیت انتخاب‌شده</em></div>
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
        <div class="character-picker">${CHARACTERS.map(c=>`<button type="button" class="character-option ${current?.characterId===c.id?'selected':''}" data-character="${c.id}" style="--fighter-a:${c.a};--fighter-b:${c.b}"><img src="${characterPortrait(c)}" alt="${escapeAttr(c.name)}"><b>${c.name}</b><small>${c.role}</small></button>`).join('')}</div>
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
      const selected=profiles[0]&&CHARACTERS.find(c=>c.id===profiles[0].characterId);
      const detail=index===15&&selected?'توانایی POWER BATTLE: '+selected.ability.name+' — '+selected.ability.description:(GAME_WARDROBE[index]||'لباس متناسب با بازی');
      wardrobe.innerHTML=`<span>${index===15?'ویژگی شخصیت':'لباس اختصاصی '+escapeHtml(games[index]?.[1]||'بازی')}</span><strong>${escapeHtml(detail)}</strong>`;
      host.dataset.activeGame=String(activeGame);
    },
    getProfiles:()=>profiles.map(p=>({...p,character:CHARACTERS.find(c=>c.id===p.characterId)})),
    chooseMatchPlayers(mode,gameIndex,onConfirm){
      if(!profiles.length){openEditor(-1);return false;}
      const max=mode==='duo'?2:1;
      const selected=new Set();
      const modal=document.createElement('div');
      modal.className='character-modal match-player-modal';
      modal.innerHTML=`
        <section class="character-modal-card match-player-card" role="dialog" aria-modal="true">
          <button class="character-close" type="button" aria-label="بستن">×</button>
          <span class="character-kicker">MATCH LINEUP</span>
          <h2>شما کدام هستید؟</h2>
          <p>بازیکن‌های این مسابقه را انتخاب کن. شخصیت انتخابی در همه بازی‌ها همراهت می‌ماند.</p>
          <div class="match-player-grid">${profiles.map((p,i)=>{const c=CHARACTERS.find(x=>x.id===p.characterId);return `
            <button type="button" class="match-player-option" data-player-index="${i}" style="--fighter-a:${c.a};--fighter-b:${c.b}">
              <img class="match-player-avatar" src="${characterPortrait(c)}" alt="${escapeAttr(c.name)}"><b>${escapeHtml(p.name)}</b><small>${c.name}</small><em>انتخاب بازیکن</em>
            </button>`;}).join('')}</div>
          <p class="match-player-hint">برای این حالت ${max===2?'دو بازیکن':'یک بازیکن'} انتخاب کن.</p>
          <button class="character-save" type="button" disabled>تأیید ترکیب</button>
        </section>`;
      document.body.appendChild(modal);
      const close=()=>modal.remove();
      modal.querySelector('.character-close').onclick=close;
      modal.addEventListener('click',e=>{if(e.target===modal)close()});
      const confirm=modal.querySelector('.character-save');
      const hint=modal.querySelector('.match-player-hint');
      const refresh=()=>{
        confirm.disabled=selected.size!==max;
        confirm.textContent=selected.size===max?'تأیید ترکیب و ورود به بازی':`انتخاب ${max-selected.size} بازیکن دیگر`;
        hint.textContent=selected.size===max?'ترکیب آماده است.':'برای این حالت '+(max===2?'دو بازیکن':'یک بازیکن')+' انتخاب کن.';
      };
      modal.querySelectorAll('[data-player-index]').forEach(button=>button.onclick=()=>{
        const index=Number(button.dataset.playerIndex);
        if(selected.has(index))selected.delete(index);
        else if(selected.size<max)selected.add(index);
        else if(max===1){selected.clear();selected.add(index);}
        else return;
        button.classList.toggle('selected',selected.has(index));
        button.querySelector('em').textContent=selected.has(index)?'انتخاب شد':'انتخاب بازیکن';
        refresh();
      });
      confirm.onclick=()=>{
        if(selected.size!==max)return;
        const chosen=[...selected].map(index=>({...profiles[index],character:CHARACTERS.find(c=>c.id===profiles[index].characterId)}));
        close();
        const selectedCharacter=chosen[0]?.character;
        const detail=gameIndex===15&&selectedCharacter?'توانایی POWER BATTLE: '+selectedCharacter.ability.name+' — '+selectedCharacter.ability.description:(GAME_WARDROBE[gameIndex]||'لباس متناسب با بازی');
        wardrobe.innerHTML=`<span>${gameIndex===15?'ویژگی شخصیت':'لباس اختصاصی '+escapeHtml(games[gameIndex]?.[1]||'بازی')}</span><strong>${escapeHtml(detail)}</strong>`;
        onConfirm?.(chosen);
      };
      refresh();
      return true;
    },
    openEditor
  };
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function escapeAttr(value){return escapeHtml(value)}
