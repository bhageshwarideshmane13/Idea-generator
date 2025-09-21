/* script.js
   Idea Generator — Reset now clears immediately (no confirm)
   Full file: restart + reset both work; reset does not prompt
*/

(() => {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {

    // Helper to get element by id
    const $ = id => document.getElementById(id);

    // Pages
    const welcomePage = $('welcome-page');
    const generatorPage = $('generator-page');
    const thankPage = $('thankyou-page');

    // Inputs / UI
    const usernameInput = $('username-input');
    const startBtn = $('start-btn');
    const typewriterEl = $('typewriter');
    const welcomeSub = $('welcome-sub');
    const greetingEl = $('greeting');

    // Main buttons
    const generateBtn = $('generate-btn');
    const likeBtn = $('like-btn');
    const skipBtn = $('skip-btn');
    const doneBtn = $('done-btn');

    // Idea card
    const ideaText = $('idea-text');
    const ideaEmoji = $('idea-emoji');
    const ideaCard = $('idea-card');

    // Sidebar / actions
    const likedListEl = $('liked-list');
    const shareBtn = $('share-btn');
    const exportBtn = $('export-btn');

    // Progress
    const progressFill = $('progress-fill');
    const progressText = $('progress-text');

    // Floating layer (hearts)
    const floatingLayer = $('floating-layer');

    // Theme / audio
    const themeToggle = $('theme-toggle');
    const muteToggle = $('mute-toggle');
    const muteIcon = $('mute-icon');

    // Onboarding tip
    const onboardTip = $('onboard-tip');
    const logoBtn = $('logo-btn');

    // Thank-you and control buttons
    const thankRestart = $('thank-restart');
    const thankReset = $('thank-reset');      // reset liked ideas (no confirm now)
    const clearLikesBtn = $('clear-likes');   // sidebar clear (no confirm now)
    const restartSessionBtn = $('restart-session');

    // Summary elements
    const summaryGenerated = $('summary-generated');
    const summaryLiked = $('summary-liked');
    const summaryLikedList = $('summary-liked-list');
    const badgesContainer = $('badges-container');

    // optional background canvas
    const bgCanvas = $('bg-canvas');

    // Storage keys
    const STORAGE = {
      NAME: 'ig_username_final',
      LIKES: 'ig_likes_final',
      THEME: 'ig_theme_final',
      MUTE:  'ig_mute_final',
      ONBOARD: 'ig_onboard_final'
    };

    // Procedural data
    const VERBS = ['Build','Design','Create','Prototype','Launch','Optimize','Automate','Gamify','Customize','Reimagine','Blend','Curate','Map','Track','Predict','Democratize','Visualize','Scale','Connect'];
    const TARGETS = ['a study app','a community platform','a microservice','an educational game','a mental health tool','a travel planner','a budgeting assistant','a recipe recommender','a data dashboard','a local marketplace','a wearable interface','a sustainability tracker','a virtual mentor','a content remixer','a fitness buddy'];
    const TWISTS = ['using AI','with AR features','for microlearning','for seniors','with zero UI','with social incentives','for offline-first','with gamified rewards','based on mood','for low-bandwidth','with blockchain','with ambient notifications','with minimal friction'];
    const EMOJIS = ['💡','🚀','🎯','🧠','🎮','📱','🌐','🔧','🎨','🪄','🤖','🌱','📊','🧭','🛠️','✨','⚡','💬','🧩','🔬'];

    // State
    let username = null;
    let likedIdeas = []; // {text, emoji, timestamp}
    let sessionGenerated = 0;
    let totalGenerated = 0;
    let muted = false;
    let currentIdea = null;

    // Audio helpers
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let audioCtx = null;
    function ensureAudio(){
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(()=>{});
      return audioCtx;
    }
    function playTone(freq=440, dur=0.08, type='sine'){
      if (muted) return;
      const ctx = ensureAudio(); if (!ctx) return;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = 0.001;
      o.connect(g); g.connect(ctx.destination);
      const now = ctx.currentTime;
      g.gain.exponentialRampToValueAtTime(0.12, now+0.02);
      o.start(now); g.gain.exponentialRampToValueAtTime(0.0001, now+dur);
      o.stop(now+dur+0.02);
    }
    function playEffect(kind='generate'){
      if (muted) return;
      if (kind === 'generate') playTone(720,0.06,'triangle');
      else if (kind === 'like'){ playTone(1000,0.10,'sine'); setTimeout(()=>playTone(1300,0.06,'sine'), 70); }
      else if (kind === 'done') playTone(880,0.12,'square');
      else if (kind === 'skip') playTone(520,0.06,'triangle');
    }

    // Utilities
    const rand = arr => arr[Math.floor(Math.random()*arr.length)];
    const saveJSON = (k,v) => localStorage.setItem(k, JSON.stringify(v));
    const loadJSON = (k,fallback) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fallback; } catch(e) { return fallback; } };

    // Persistence wrappers
    function saveLikes(){ saveJSON(STORAGE.LIKES, likedIdeas); }
    function loadLikes(){ likedIdeas = loadJSON(STORAGE.LIKES, []); }
    function saveName(){ if (username) localStorage.setItem(STORAGE.NAME, username); }
    function loadName(){ const n = localStorage.getItem(STORAGE.NAME); if (n) username = n; }
    function saveTheme(t){ localStorage.setItem(STORAGE.THEME, t === 'light' ? 'light' : 'dark'); }
    function loadTheme(){ return localStorage.getItem(STORAGE.THEME) === 'light' ? 'light' : 'dark'; }
    function saveMute(){ localStorage.setItem(STORAGE.MUTE, muted ? '1' : '0'); }
    function loadMute(){ return localStorage.getItem(STORAGE.MUTE) === '1'; }
    function setOnboardFlag(){ localStorage.setItem(STORAGE.ONBOARD, '1'); }
    function hasOnboardFlag(){ return !!localStorage.getItem(STORAGE.ONBOARD); }

    // UI updates
    function updateProgress(){
      if (progressText) progressText.textContent = sessionGenerated;
      const pct = Math.min(1, sessionGenerated / 10);
      if (progressFill) progressFill.style.width = `${Math.round(pct*100)}%`;
    }

    function renderLiked(){
      if (!likedListEl) return;
      likedListEl.innerHTML = '';
      if (!likedIdeas.length) {
        likedListEl.innerHTML = '<small class="muted">No liked ideas yet — click ❤️ to save.</small>';
        return;
      }
      likedIdeas.forEach((it, idx) => {
        const el = document.createElement('div');
        el.className = 'liked-tag';
        el.innerHTML = `<span style="font-size:16px">${it.emoji}</span>
                        <span style="margin-left:8px;max-width:160px;display:inline-block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${it.text}</span>
                        <button class="btn small remove-like" data-index="${idx}" title="Remove"><i class="fa-solid fa-xmark"></i></button>`;
        likedListEl.appendChild(el);
        el.querySelector('.remove-like').addEventListener('click', () => {
          likedIdeas.splice(idx, 1);
          saveLikes();
          renderLiked();
        });
      });
    }

    function renderSummary(){
      if (summaryGenerated) summaryGenerated.textContent = totalGenerated;
      if (summaryLiked) summaryLiked.textContent = likedIdeas.length;
      if (summaryLikedList) {
        summaryLikedList.innerHTML = '';
        likedIdeas.forEach(it => {
          const t = document.createElement('div');
          t.className = 'liked-tag';
          t.textContent = `${it.emoji} ${it.text}`;
          summaryLikedList.appendChild(t);
        });
      }
      if (badgesContainer) {
        badgesContainer.innerHTML = '';
        const badges = [];
        if (likedIdeas.length >= 1) badges.push({emoji:'🏅', name:'First Like'});
        if (likedIdeas.length >= 5) badges.push({emoji:'🏆', name:'5 Likes'});
        const targets = likedIdeas.map(l => l.text.split(' ').slice(1,4).join(' '));
        if ((new Set(targets)).size >= 3) badges.push({emoji:'💖', name:'Category Lover'});
        badges.forEach(b => {
          const be = document.createElement('div'); be.className = 'badge'; be.innerHTML = `${b.emoji} <span>${b.name}</span>`;
          badgesContainer.appendChild(be);
        });
      }
    }

    // Toast
    function toast(msg, ms = 1600){
      const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(()=> { t.style.opacity = '0'; t.style.transform = 'translateY(6px)'; }, ms - 200);
      setTimeout(()=> t.remove(), ms);
    }

    // Hearts
    function burstHearts(n = 12){
      if (!floatingLayer) return;
      for (let i=0;i<n;i++){
        const el = document.createElement('div'); el.className = 'float-heart';
        el.style.left = (45 + Math.random()*20) + '%';
        el.style.top = (50 + Math.random()*10) + '%';
        el.style.fontSize = `${12 + Math.random()*22}px`;
        el.textContent = ['❤️','💙','💜','💛','✨'][Math.floor(Math.random()*5)];
        floatingLayer.appendChild(el);
        const dx = (Math.random()*220 - 110), dy = -(120 + Math.random()*80);
        el.animate([{transform:'translate(0,0) scale(1)', opacity:1}, { transform: `translate(${dx}px, ${dy}px) scale(0.7)`, opacity:0 }], { duration: 1000 + Math.random()*600, easing:'cubic-bezier(.2,.9,.2,1)'});
        setTimeout(()=> el.remove(), 1200 + Math.random()*800);
      }
    }

    // Share & Export (robust)
    async function shareLikedToClipboard(){
      if (!likedIdeas.length) { toast('No liked ideas to share'); return; }
      const text = likedIdeas.map(i => `${i.emoji} ${i.text}`).join('\n');
      try { await navigator.clipboard.writeText(text); toast('Liked ideas copied to clipboard!'); }
      catch(e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Copied (fallback)'); }
    }

    async function exportLikedAsTxt(){
      if (!likedIdeas.length) { toast('No liked ideas to export'); return; }
      const filename = 'liked-ideas.txt';
      const text = likedIdeas.map(i => `${i.emoji} ${i.text}`).join('\n');

      if (window.showSaveFilePicker) {
        try {
          const handle = await window.showSaveFilePicker({ suggestedName: filename, types: [{ description:'Text file', accept: { 'text/plain': ['.txt'] } }]});
          const writable = await handle.createWritable(); await writable.write(text); await writable.close();
          toast('Saved liked ideas (you chose folder)');
          return;
        } catch(err) { console.warn('FS API cancelled/failed', err); }
      }

      try {
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(()=> URL.revokeObjectURL(url), 2000);
        toast('Downloaded liked ideas (check Downloads)');
      } catch(err) {
        console.error('Export failed', err); toast('Export failed');
      }
    }

    // Typewriter (once)
    function typeTextOnce(text, cb){
      if (!typewriterEl) { if(cb) cb(); return; }
      typewriterEl.textContent = '';
      let i = 0;
      (function step(){
        if (i < text.length) { typewriterEl.textContent += text[i++]; setTimeout(step, 38 + Math.random()*40); }
        else { typewriterEl.animate([{transform:'translateY(0)'},{transform:'translateY(-8px)'},{transform:'translateY(0)'}], { duration: 1000, easing: 'cubic-bezier(.2,.9,.2,1)'}); if (cb) cb(); }
      })();
    }

    // Idea generation
    function generateIdea(){
      playEffect('generate');
      const verb = rand(VERBS), target = rand(TARGETS), twist = rand(TWISTS), emoji = rand(EMOJIS);
      const text = `${verb} ${target} ${twist}`;
      sessionGenerated++; totalGenerated++;
      currentIdea = { text, emoji, timestamp: Date.now() };
      if (ideaEmoji) ideaEmoji.textContent = emoji;
      if (ideaText) ideaText.textContent = text;
      if (ideaCard) { ideaCard.classList.remove('card-enter','shimmer'); void ideaCard.offsetWidth; ideaCard.classList.add('card-enter','shimmer'); }
      updateProgress();
      return currentIdea;
    }

    // Like / Skip / Done
    function likeCurrent(){
      if (!currentIdea || !currentIdea.text) { toast('Nothing to like yet'); return; }
      if (likedIdeas.some(i => i.text === currentIdea.text)) { toast('Already liked'); playEffect('skip'); return; }
      likedIdeas.push(currentIdea);
      saveLikes();
      renderLiked();
      toast("I'm glad you like the idea!");
      burstHearts();
      playEffect('like');
    }

    function skipCurrent(){
      toast("Okay, I’ll generate another idea for you.");
      if (ideaCard) { ideaCard.classList.add('slide-away'); playEffect('skip'); setTimeout(()=> { ideaCard.classList.remove('slide-away'); generateIdea(); }, 420); }
      else generateIdea();
    }

    function doneFlow(){
      playEffect('done');
      renderSummary();
      if (generatorPage) { generatorPage.classList.add('hidden'); generatorPage.setAttribute('aria-hidden','true'); }
      if (thankPage) { thankPage.classList.remove('hidden'); thankPage.setAttribute('aria-hidden','false'); }
      // fireworks intentionally removed
    }

    // Tilt
    function attachTilt(el){
      if (!el) return;
      el.addEventListener('mousemove', (ev) => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2;
        const dx = ev.clientX - cx, dy = ev.clientY - cy;
        const rx = (dy / rect.height) * -8, ry = (dx / rect.width) * 8;
        el.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      });
      el.addEventListener('mouseleave', ()=> el.style.transform = '');
    }

    // Theme & Mute UI
    function applyTheme(theme){
      if (theme === 'light') {
        document.documentElement.style.setProperty('--bg1','#eaf6ff');
        document.documentElement.style.setProperty('--bg2','#e8f2ff');
        document.documentElement.style.setProperty('--neon-1','#4abef7');
        document.documentElement.style.setProperty('--neon-2','#7b9cff');
        document.body.style.color = '#042033';
        if (themeToggle) themeToggle.checked = true;
      } else {
        document.documentElement.style.setProperty('--bg1','#041226');
        document.documentElement.style.setProperty('--bg2','#071535');
        document.documentElement.style.setProperty('--neon-1','#7efcdb');
        document.documentElement.style.setProperty('--neon-2','#7aa2ff');
        document.body.style.color = '#e9f1ff';
        if (themeToggle) themeToggle.checked = false;
      }
      saveTheme(theme);
    }

    function updateMuteUI(){
      if (!muteIcon || !muteToggle) return;
      muteIcon.className = muted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high';
      muteToggle.setAttribute('aria-pressed', muted ? 'true' : 'false');
    }

    // ---------- Button handlers (Reset now immediate) ----------

    // Clear Likes (sidebar) - direct clear, no confirm
    if (clearLikesBtn) {
      clearLikesBtn.addEventListener('click', () => {
        likedIdeas = [];
        saveLikes();
        renderLiked();
        toast('All liked ideas cleared');
      });
    }

    // Restart Session (sidebar) - reset session counters
    if (restartSessionBtn) {
      restartSessionBtn.addEventListener('click', () => {
        sessionGenerated = 0;
        totalGenerated = 0;
        updateProgress();
        toast('Session restarted');
      });
    }

    // Thank page Restart - go back to generator & reset counters
    if (thankRestart) {
      thankRestart.addEventListener('click', () => {
        if (generatorPage) generatorPage.classList.remove('hidden');
        if (thankPage) thankPage.classList.add('hidden');
        sessionGenerated = 0;
        totalGenerated = 0;
        updateProgress();
        toast('Session restarted — welcome back!');
        setTimeout(() => generateIdea(), 200);
      });
    }

    // Thank page Reset - direct clear liked ideas, no confirm
    if (thankReset) {
      thankReset.addEventListener('click', () => {
        likedIdeas = [];
        saveLikes();
        renderLiked();
        renderSummary();
        toast('All liked ideas cleared');
      });
    }

    // ---------- Main bindings ----------
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        const val = (usernameInput && usernameInput.value || '').trim();
        if (!val && username) { enterGenerator(); return; }
        if (!val) { usernameInput && usernameInput.focus(); return toast('Please enter your name'); }
        username = val;
        saveName();
        enterGenerator();
      });
    }
    if (usernameInput) usernameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') startBtn && startBtn.click(); });

    generateBtn && generateBtn.addEventListener('click', () => { currentIdea = generateIdea(); });
    likeBtn && likeBtn.addEventListener('click', () => likeCurrent());
    skipBtn && skipBtn.addEventListener('click', () => skipCurrent());
    doneBtn && doneBtn.addEventListener('click', () => doneFlow());

    shareBtn && shareBtn.addEventListener('click', () => shareLikedToClipboard());
    exportBtn && exportBtn.addEventListener('click', () => exportLikedAsTxt());

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (['INPUT','TEXTAREA'].includes((e.target && e.target.tagName) || '')) return;
      const k = e.key.toLowerCase();
      if (k === 'g') generateBtn && generateBtn.click();
      if (k === 'l') likeBtn && likeBtn.click();
      if (k === 's') skipBtn && skipBtn.click();
      if (k === 'd') doneBtn && doneBtn.click();
    });

    // Ensure audio resumes
    ['click','keydown','touchstart'].forEach(ev => window.addEventListener(ev, () => ensureAudio(), { once: true }));

    // ---------- Enter generator ----------
    function enterGenerator(){
      if (greetingEl) greetingEl.textContent = `Hello, ${username}!`;
      saveName();
      if (welcomePage) welcomePage.classList.add('hidden');
      if (generatorPage) { generatorPage.classList.remove('hidden'); generatorPage.setAttribute('aria-hidden','false'); }
      loadLikes();
      renderLiked();
      sessionGenerated = 0; totalGenerated = 0;
      updateProgress();
      setTimeout(()=> generateIdea(), 220);
      if (!hasOnboardFlag()) { showOnboardingTip(); setOnboardFlag(); }
    }

    // Onboarding helper
    function showOnboardingTip() {
      if (!onboardTip) return;
      onboardTip.style.opacity = 0;
      onboardTip.animate([{opacity:0, transform:'translateY(8px)'},{opacity:1, transform:'translateY(0)'}], { duration: 700, easing: 'ease', fill: 'forwards' });
    }
    function setOnboardFlag(){ localStorage.setItem(STORAGE.ONBOARD, '1'); }

    // Tilt attach
    attachTilt(ideaCard);

    // Init
    function init(){
      loadName();
      loadLikes();
      muted = loadMute();
      updateMuteUI();
      applyTheme(loadTheme());
      if (username) {
        if (usernameInput) usernameInput.value = username;
        typeTextOnce("Welcome to the Idea Generator", () => { if (welcomeSub) welcomeSub.textContent = `Welcome back, ${username}! Ready for fresh ideas?`; });
      } else {
        typeTextOnce("Welcome to the Idea Generator", () => { if (welcomeSub) welcomeSub.textContent = "Create unlimited creative ideas — procedural and playful ✨"; });
      }
      if (bgCanvas) startParticles(bgCanvas);
    }

    // Small helpers defined later
    function saveName(){ if (username) localStorage.setItem(STORAGE.NAME, username); }
    function loadName(){ const n = localStorage.getItem(STORAGE.NAME); if (n) username = n; }
    function saveLikes(){ saveJSON(STORAGE.LIKES, likedIdeas); }
    function loadLikes(){ likedIdeas = loadJSON(STORAGE.LIKES, []); }
    function saveTheme(theme){ localStorage.setItem(STORAGE.THEME, theme === 'light' ? 'light' : 'dark'); }
    function loadTheme(){ return localStorage.getItem(STORAGE.THEME) === 'light' ? 'light' : 'dark'; }
    function saveMute(){ localStorage.setItem(STORAGE.MUTE, muted ? '1' : '0'); }
    function loadMute(){ return localStorage.getItem(STORAGE.MUTE) === '1'; }

    function attachTilt(el){
      if (!el) return;
      el.addEventListener('mousemove', (ev) => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2;
        const dx = ev.clientX - cx, dy = ev.clientY - cy;
        const rx = (dy / rect.height) * -8, ry = (dx / rect.width) * 8;
        el.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      });
      el.addEventListener('mouseleave', ()=> el.style.transform = '');
    }

    function typeTextOnce(text, cb){
      if (!typewriterEl) { if(cb) cb(); return; }
      typewriterEl.textContent = '';
      let i = 0;
      (function step(){ if (i < text.length) { typewriterEl.textContent += text[i++]; setTimeout(step, 38 + Math.random()*40); } else { typewriterEl.animate([{transform:'translateY(0)'},{transform:'translateY(-8px)'},{transform:'translateY(0)'}], { duration: 1000, easing: 'cubic-bezier(.2,.9,.2,1)'}); if(cb) cb(); } })();
    }

    // Simple particle background (optional)
    function startParticles(canvasEl){
      if (!canvasEl) return;
      const ctx = canvasEl.getContext('2d');
      let w = canvasEl.width = innerWidth, h = canvasEl.height = innerHeight;
      const parts = []; const density = Math.max(12, Math.round((w*h)/90000));
      for (let i=0;i<density;i++) parts.push({ x:Math.random()*w, y:Math.random()*h, dx:(Math.random()*0.7-0.35), dy:(Math.random()*0.4-0.2)-0.05, r:0.7+Math.random()*3, hue:200+Math.random()*120 });
      window.addEventListener('resize', ()=> { w = canvasEl.width = innerWidth; h = canvasEl.height = innerHeight; });
      (function draw(){
        ctx.clearRect(0,0,w,h);
        const g = ctx.createLinearGradient(0,0,w,h); g.addColorStop(0,'rgba(10,14,30,0.08)'); g.addColorStop(1,'rgba(2,6,12,0.12)');
        ctx.fillStyle = g; ctx.fillRect(0,0,w,h);
        parts.forEach(p=> { p.x += p.dx; p.y += p.dy; if (p.y < -50) p.y = h+40; if (p.x < -60) p.x = w+60; if (p.x > w+60) p.x = -60; const grd = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,24 + p.r*10); grd.addColorStop(0, `hsla(${p.hue},90%,70%,0.9)`); grd.addColorStop(0.2, `hsla(${p.hue},80%,66%,0.12)`); grd.addColorStop(1,'rgba(0,0,0,0)'); ctx.beginPath(); ctx.fillStyle=grd; ctx.arc(p.x,p.y,30 + p.r*6,0,Math.PI*2); ctx.fill(); });
        requestAnimationFrame(draw);
      })();
    }

    // Initialize
    init();

    // Expose debug
    window.IG_APP = {
      generate: () => generateIdea(),
      like: () => likeCurrent(),
      likes: () => likedIdeas.slice()
    };

  }); // DOMContentLoaded end

})(); // IIFE end
