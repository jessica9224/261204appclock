const defaults={focus:25,short:5,long:15};
const stored=readStore();
let durations={...defaults,...stored.durations};
let tasks=stored.tasks||[];
let sessions=stored.sessions||0;
let soundOn=stored.soundOn!==false;
let mode='focus',remaining=durations.focus*60,total=remaining,interval=null;
const $=id=>document.getElementById(id);
const clockArea = $('clock-area');
const backgroundSetting = $('background-setting');
const seasonSetting = $('season-setting');
const effectSetting = $('effect-setting');
const seasonDecoration = $('season-decoration');
const settingsDialog = $('settings-dialog');
const backgroundOptions = Array.from(backgroundSetting.options, option => option.value);
let background = backgroundOptions.includes(stored.background)
  ? stored.background
  : 'default';

const seasonOptions = Array.from(seasonSetting.options, option => option.value);
let season = seasonOptions.includes(stored.season) ? stored.season : 'none';

let effect = stored.effect === 'crystal' ? 'crystal' : 'water';
const seasonalSymbols = {
  none: [],
  spring: ['✿', '❀', '✿', '❀', '✿', '❀', '✿', '❀'],
  summer: ['☀︎', '🍦', '🍨', '☀︎', '🍦', '☀︎', '☀︎', '🍦'],
  autumn: ['🍁', '🍂', '🍁', '🍂', '🍁', '🍂', '🍂', '🍁'],
  winter: ['❄︎', '❅', '❆', '❄︎', '❅', '❆', '❄︎', '❅'],
};

function showAppearance(pattern, decoration, material) {
  document.body.dataset.background = pattern;
  clockArea.dataset.effect = material;
  // Reuse the current decoration nodes so saving keeps their animation phase.
  if (document.body.dataset.season !== decoration) {
    document.body.dataset.season = decoration;
    const ornaments = seasonalSymbols[decoration].map(symbol => {
      const ornament = document.createElement('span');
      ornament.textContent = symbol;
      return ornament;
    });
    seasonDecoration.replaceChildren(...ornaments);
  }
}
const modes={focus:{caption:'專注時間',hint:'一段專注，完成一件重要的事。',button:'開始專注'},short:{caption:'短暫休息',hint:'離開螢幕，伸展一下身體。',button:'開始休息'},long:{caption:'好好休息',hint:'你值得一段長一點的休息。',button:'開始休息'}};
function readStore(){try{return JSON.parse(localStorage.getItem('pomodoro-state')||'{}')}catch{return {}}}
function save(){localStorage.setItem('pomodoro-state',JSON.stringify({durations,tasks,sessions,soundOn,background,season,effect}))}
function renderTime() {
  const minutes = String(Math.floor(remaining / 60)).padStart(2, '0');
  const seconds = String(remaining % 60).padStart(2, '0');
  const time = `${minutes}:${seconds}`;
  $('time-display').textContent = time;
  document.title = `${time} — 番茄時間`;

  const circumference = 2 * Math.PI * 137;
  const elapsedRatio = 1 - remaining / total;
  const ring = $('ring-progress');
  ring.style.strokeDasharray = circumference;
  ring.style.strokeDashoffset = circumference * elapsedRatio;
  clockArea.style.setProperty('--water-level', `${elapsedRatio * 100}%`);
}
function setMode(next){pause();mode=next;remaining=durations[mode]*60;total=remaining;document.querySelectorAll('.mode-tab').forEach(tab=>{const active=tab.dataset.mode===mode;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active))});clockArea.dataset.mode=mode;$('clock-caption').textContent=modes[mode].caption;$('clock-hint').textContent=modes[mode].hint;$('start-button').querySelector('span:last-child').textContent=modes[mode].button;renderTime()}
function pause(){if(interval){clearInterval(interval);interval=null}clockArea.classList.remove('is-running');const b=$('start-button');b.classList.remove('is-running');b.querySelector('.play-icon').textContent='▶';b.querySelector('span:last-child').textContent=modes[mode].button}
function complete(){pause();remaining=0;renderTime();if(mode==='focus'){sessions++;save();renderSessions();}if(soundOn)beep();if('Notification'in window&&Notification.permission==='granted')new Notification(mode==='focus'?'專注完成！':'休息結束！',{body:mode==='focus'?'做得好，起來休息一下吧。':'準備好回到專注了嗎？'});$('clock-hint').textContent=mode==='focus'?'做得好，起來休息一下吧。':'休息結束，準備回到專注吧。';}
function start(){if(interval){pause();return}if(remaining===0){remaining=durations[mode]*60;total=remaining;renderTime()}if('Notification'in window&&Notification.permission==='default')Notification.requestPermission();const b=$('start-button');b.classList.add('is-running');clockArea.classList.add('is-running');b.querySelector('.play-icon').textContent='Ⅱ';b.querySelector('span:last-child').textContent='暫停';interval=setInterval(()=>{remaining--;renderTime();if(remaining<=0)complete()},1000)}
function beep(){try{const ctx=new(window.AudioContext||window.webkitAudioContext)(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.connect(gain);gain.connect(ctx.destination);osc.frequency.value=660;gain.gain.setValueAtTime(.001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.18,ctx.currentTime+.04);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.8);osc.start();osc.stop(ctx.currentTime+.8)}catch{}}
function renderSessions(){$('session-count').textContent=sessions%5||0}
function renderTasks(){const list=$('task-list');list.replaceChildren();tasks.forEach(task=>{const li=document.createElement('li');li.className=`task-item${task.done?' done':''}`;const check=document.createElement('input');check.type='checkbox';check.className='task-check';check.checked=task.done;check.setAttribute('aria-label',`完成任務：${task.text}`);check.addEventListener('change',()=>{task.done=check.checked;save();renderTasks()});const text=document.createElement('span');text.className='task-text';text.textContent=task.text;const del=document.createElement('button');del.className='delete-task';del.type='button';del.textContent='×';del.setAttribute('aria-label',`刪除任務：${task.text}`);del.addEventListener('click',()=>{tasks=tasks.filter(t=>t.id!==task.id);save();renderTasks()});li.append(check,text,del);list.append(li)});$('empty-note').hidden=tasks.length>0;$('task-progress').textContent=`${tasks.filter(t=>t.done).length} 項完成`}
document.querySelectorAll('.mode-tab').forEach(tab=>tab.addEventListener('click',()=>setMode(tab.dataset.mode)));
$('start-button').addEventListener('click',start);$('reset-button').addEventListener('click',()=>{pause();remaining=durations[mode]*60;total=remaining;renderTime()});$('skip-button').addEventListener('click',()=>setMode(mode==='focus'?(sessions>0&&sessions%4===0?'long':'short'):'focus'));
$('task-form').addEventListener('submit',e=>{e.preventDefault();const input=$('task-input'),text=input.value.trim();if(!text)return;tasks.push({id:Date.now(),text,done:false});input.value='';save();renderTasks();input.focus()});$('clear-completed').addEventListener('click',()=>{tasks=tasks.filter(task=>!task.done);save();renderTasks()});
$('settings-open').addEventListener('click', () => {
  $('focus-setting').value = durations.focus;
  $('short-setting').value = durations.short;
  $('long-setting').value = durations.long;
  $('sound-setting').checked = soundOn;
  backgroundSetting.value = background;
  seasonSetting.value = season;
  effectSetting.value = effect;
  clockArea.classList.add('is-previewing');
  settingsDialog.showModal();
});

function previewAppearance() {
  showAppearance(backgroundSetting.value, seasonSetting.value, effectSetting.value);
}

backgroundSetting.addEventListener('change', previewAppearance);
seasonSetting.addEventListener('change', previewAppearance);
effectSetting.addEventListener('change', previewAppearance);

settingsDialog.addEventListener('close', () => {
  clockArea.classList.remove('is-previewing');
  showAppearance(background, season, effect);
});

$('save-settings').addEventListener('click', event => {
  event.preventDefault();
  const values = {
    focus: Number($('focus-setting').value),
    short: Number($('short-setting').value),
    long: Number($('long-setting').value),
  };
  if (Object.values(values).some(value => !Number.isFinite(value) || value < 1)) return;

  const durationChanged = Object.keys(values).some(key => values[key] !== durations[key]);
  durations = values;
  soundOn = $('sound-setting').checked;
  background = backgroundSetting.value;
  season = seasonSetting.value;
  effect = effectSetting.value;

  if (durationChanged) {
    pause();
    remaining = durations[mode] * 60;
    total = remaining;
    renderTime();
  }

  showAppearance(background, season, effect);
  save();
  settingsDialog.close();
});

showAppearance(background, season, effect);
renderSessions();renderTasks();renderTime();
