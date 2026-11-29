const CRITERIA=[['K1','Teslimat Hızı','Siparişin verildikten sonra ne kadar sürede teslim edildiği.'],['K2','Uygulama Kullanım Kolaylığı','Arayüz tasarımı, sipariş süreci ve gezinme kolaylığı.'],['K3','Fiyat ve Kampanyalar','Yemek fiyatları, indirim kampanyaları ve teslimat ücreti uygunluğu.'],['K4','Restoran Çeşitliliği','Erişilebilen restoran ve mutfak türlerinin zenginliği.'],['K5','Müşteri Desteği','Sorun ve şikayetlerin çözümünde sunulan destek kalitesi ve hızı.']];
const APPS=['Yemeksepeti','Getir','Trendyol Go (Uber Eats)','Migros Yemek','Fuudy'];
const PAIRS=[];for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)PAIRS.push([i,j]);
const STORE='fooddecision_responses_v1';

// 1. Adımda kopyaladığın Google Apps Script Web App URL'sini buraya yapıştır:
const GOOGLE_SCRIPT_URL='https://script.google.com/macros/s/AKfycbx6PnUYWzn4AjgDYZwzmQ-k4QcetD3B3ZTpvREoAnwiEM-Uc6i7JZVpzOQIVM4FyUDLdA/exec';

let toastTimer;
let responsesCache=[];
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];

function hasRemote(){
  return GOOGLE_SCRIPT_URL && !GOOGLE_SCRIPT_URL.startsWith('BURAYA_');
}

function getLocalResponses(){
  try{return JSON.parse(localStorage.getItem(STORE)||'[]')}catch{return []}
}

function saveLocalResponses(v){
  localStorage.setItem(STORE,JSON.stringify(v));
}

function getResponses(){
  return responsesCache;
}

async function syncResponses(){
  if(hasRemote()){
    try{
      const res=await fetch(GOOGLE_SCRIPT_URL);
      if(!res.ok)throw new Error('Okuma hatası');
      const data=await res.json();
      responsesCache=Array.isArray(data)?data:[];
      saveLocalResponses(responsesCache);
      return responsesCache;
    }catch(e){
      console.error(e);
    }
  }
  responsesCache=getLocalResponses();
  return responsesCache;
}

function notify(msg){
  const t=$('#toast');
  t.textContent=msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove('show'),2800);
}

function renderStatic(){
  $('#criteriaPreview').innerHTML=CRITERIA.map(c=>`<div class="criterion-row"><span class="code-badge">${c[0]}</span><div><b>${c[1]}</b><small>${c[2]}</small></div></div>`).join('');
  $('#alternativesPreview').innerHTML=APPS.map((a,i)=>`<div class="alt-row"><span class="alt-symbol">${['🍽️','⚡','🛵','🛒','🍴'][i]}</span><div><b>${a}</b><small>Alternatif A${i+1}</small></div></div>`).join('');
  $('#pairList').innerHTML=PAIRS.map(([i,j],n)=>`<div class="pair-row"><span class="pair-name">${CRITERIA[i][1]}</span><div class="scale-options" role="radiogroup" aria-label="${CRITERIA[i][1]} ve ${CRITERIA[j][1]} karşılaştırması">${[9,7,5,3,1,3,5,7,9].map((v,k)=>`<label><input type="radio" name="pair${n}" value="${k<4?v:k===4?1:1/v}" ${k===4?'checked':''}><span>${v}</span></label>`).join('')}</div><span class="pair-name">${CRITERIA[j][1]}</span></div>`).join('');
  $('#ratingBody').innerHTML=APPS.map((a,i)=>`<tr><td><span class="code-badge" style="display:inline-grid;vertical-align:middle;margin-right:7px">A${i+1}</span>${a}</td>${CRITERIA.map((c,j)=>`<td><select class="rating-select" name="rate${i}_${j}" aria-label="${a} ${c[1]}" required><option value="">–</option>${[1,2,3,4,5].map(v=>`<option value="${v}">${v}</option>`).join('')}</select></td>`).join('')}</tr>`).join('');
}

async function navigate(view){
  $$('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${view}`));
  $$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  const titles={overview:'Genel Bakış',survey:'Anket Formu',analysis:'AHP – TOPSIS Analizi',responses:'Katılımcı Yanıtları'};
  $('#pageTitle').textContent=titles[view];
  if(view==='overview'){await syncResponses();updateOverview();}
  if(view==='analysis'){await syncResponses();renderAnalysis();}
  if(view==='responses'){await syncResponses();renderResponses();}
  window.scrollTo({top:0,behavior:'smooth'});
}

$$('.nav-item').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.view)));
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.go)));

function updateProgress(){
  const f=$('#surveyForm');
  const sections=[...f.querySelectorAll('.form-section')];
  let done=0;
  sections.forEach((s,i)=>{
    const controls=[...s.querySelectorAll('select,input')];
    const valid=i===1?PAIRS.every((_,n)=>f.querySelector(`input[name="pair${n}"]:checked`)):controls.every(c=>c.checkValidity()&&c.value!=='');
    if(valid)done++;
  });
  $('#progressText').textContent=`${done} / 3 bölüm`;
  $('#progressBar').style.width=`${done/3*100}%`;
}

$('#surveyForm').addEventListener('change',updateProgress);
$('#surveyForm').addEventListener('input',updateProgress);

$('#surveyForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.currentTarget;
  if(!f.reportValidity())return;
  const fd=new FormData(f);
  const pairs=PAIRS.map((_,n)=>Number(fd.get(`pair${n}`)));
  const ratings=APPS.map((_,i)=>CRITERIA.map((_,j)=>Number(fd.get(`rate${i}_${j}`))));
  if(pairs.some(v=>!v)||ratings.some(r=>r.some(v=>!v))){
    notify('Lütfen tüm karşılaştırma ve puanlama alanlarını doldurun.');
    return;
  }

  const btn=f.querySelector('button[type="submit"]');
  if(btn){btn.disabled=true;btn.textContent='Kaydediliyor...';}

  const item={
    id:Date.now(),
    createdAt:new Date().toISOString(),
    profile:{
      frequency:fd.get('frequency'),
      favorite:fd.get('favorite'),
      age:Number(fd.get('age')),
      gender:fd.get('gender')
    },
    pairs,
    ratings
  };

  try{
    if(hasRemote()){
      await fetch(GOOGLE_SCRIPT_URL,{
        method:'POST',
        mode:'no-cors',
        headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify(item)
      });
      await new Promise(r=>setTimeout(r,800));
      await syncResponses();
    }else{
      const local=getLocalResponses();
      local.push(item);
      saveLocalResponses(local);
      responsesCache=local;
    }
    f.reset();
    updateProgress();
    notify('Yanıtınız Google E-Tabloya kaydedildi. Teşekkür ederiz!');
    updateOverview();
    await navigate('analysis');
  }catch(err){
    console.error(err);
    const local=getLocalResponses();
    local.push(item);
    saveLocalResponses(local);
    responsesCache=local;
    notify('Bağlantı sorunu oldu, yanıt bu tarayıcıya yedeklendi.');
  }finally{
    if(btn){btn.disabled=false;btn.innerHTML='Yanıtları Kaydet <span>→</span>';}
  }
});

function updateOverview(){
  $('#overviewCount').textContent=getResponses().length;
}

function geometricMean(values){
  return Math.exp(values.reduce((s,v)=>s+Math.log(v),0)/values.length);
}

function ahp(responses){
  const n=5,m=Array.from({length:n},()=>Array(n).fill(1));
  PAIRS.forEach(([i,j],p)=>{
    const vals=responses.map(r=>r.pairs[p]);
    const g=geometricMean(vals);
    m[i][j]=g;
    m[j][i]=1/g;
  });
  const col=m[0].map((_,j)=>m.reduce((s,row)=>s+row[j],0));
  const norm=m.map(row=>row.map((v,j)=>v/col[j]));
  const w=norm.map(row=>row.reduce((a,b)=>a+b,0)/n);
  const mw=m.map(row=>row.reduce((s,v,j)=>s+v*w[j],0));
  const lambda=mw.reduce((s,v,i)=>s+v/w[i],0)/n;
  const ci=(lambda-n)/(n-1);
  const ri=1.12;
  const cr=ci/ri;
  return{matrix:m,weights:w,lambda,ci,cr};
}

function topsis(responses,weights){
  const matrix=APPS.map((_,i)=>CRITERIA.map((_,j)=>responses.reduce((s,r)=>s+r.ratings[i][j],0)/responses.length));
  const norms=CRITERIA.map((_,j)=>Math.sqrt(matrix.reduce((s,row)=>s+row[j]**2,0)));
  const weighted=matrix.map(row=>row.map((v,j)=>(v/norms[j])*weights[j]));
  const idealPlus=CRITERIA.map((_,j)=>Math.max(...weighted.map(r=>r[j])));
  const idealMinus=CRITERIA.map((_,j)=>Math.min(...weighted.map(r=>r[j])));
  const ranked=APPS.map((name,i)=>{
    const dp=Math.sqrt(weighted[i].reduce((s,v,j)=>s+(v-idealPlus[j])**2,0));
    const dm=Math.sqrt(weighted[i].reduce((s,v,j)=>s+(v-idealMinus[j])**2,0));
    return{name,index:i,score:dm/(dp+dm),raw:matrix[i]};
  }).sort((a,b)=>b.score-a.score);
  return{matrix,weighted,idealPlus,idealMinus,ranked};
}

function renderAnalysis(){
  const data=getResponses();
  $('#analysisEmpty').hidden=data.length>0;
  $('#analysisContent').hidden=data.length===0;
  if(!data.length)return;
  const a=ahp(data),t=topsis(data,a.weights);
  $('#analysisSummary').innerHTML=`<div class="summary-tile"><small>Katılımcı sayısı</small><b>${data.length}</b><span>Hesaplamaya dahil edilen yanıt</span></div><div class="summary-tile"><small>En önemli kriter</small><b>${CRITERIA[a.weights.indexOf(Math.max(...a.weights))][1]}</b><span>${(Math.max(...a.weights)*100).toFixed(1)}% ağırlık</span></div><div class="summary-tile"><small>İlk sıradaki uygulama</small><b>${t.ranked[0].name}</b><span>TOPSIS yakınlık skoru ${(t.ranked[0].score).toFixed(4)}</span></div>`;
  $('#weightBars').innerHTML=a.weights.map((w,i)=>`<div class="weight-row"><label>${CRITERIA[i][1]}</label><div class="bar-track"><i style="width:${w*100}%"></i></div><strong>${(w*100).toFixed(1)}%</strong></div>`).join('');
  const consistent=a.cr<=.1;
  $('#consistencyBox').innerHTML=`<b>AHP tutarlılık kontrolü</b><br>λmax: ${a.lambda.toFixed(4)} &nbsp; | &nbsp; CI: ${a.ci.toFixed(4)} &nbsp; | &nbsp; CR: ${a.cr.toFixed(4)}<br><span class="${consistent?'status-good':'status-warn'}">${consistent?'Tutarlılık kabul edilebilir (CR ≤ 0,10).':'Tutarlılık eşiği aşıldı (CR > 0,10).'} </span><br><small>Not: 5 kriter için rassallık indeksi (RI) = 1,12 kullanılmıştır.</small>`;
  $('#rankingList').innerHTML=t.ranked.map((r,i)=>`<div class="rank-row"><span class="rank-no">${i+1}</span><div><b>${r.name}</b><small>${i===0?'En iyi alternatif':`A${r.index+1} alternatifi`}</small></div><span class="rank-score">${r.score.toFixed(4)}</span></div>`).join('');
  $('#matrixMeta').textContent=`${data.length} katılımcının ortalaması`;
  $('#decisionMatrix').innerHTML=`<thead><tr><th>Alternatif</th>${CRITERIA.map(c=>`<th>${c[0]} · ${c[1]}</th>`).join('')}</tr></thead><tbody>${t.matrix.map((row,i)=>`<tr><td>${APPS[i]}</td>${row.map(v=>`<td>${v.toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody>`;
}

function renderResponses(){
  const data=getResponses();
  $('#responseCount').textContent=`${data.length} kayıt`;
  $('#responsesEmpty').hidden=data.length>0;
  const table=$('#responsesTable');
  if(!data.length){table.innerHTML='';return}
  table.innerHTML=`<thead><tr><th>#</th><th>Tarih</th><th>Kullanım sıklığı</th><th>Favori uygulama</th><th>Yaş</th><th>Cinsiyet</th></tr></thead><tbody>${data.map((r,i)=>`<tr><td>${i+1}</td><td>${new Date(r.createdAt).toLocaleString('tr-TR')}</td><td>${r.profile.frequency}</td><td>${r.profile.favorite}</td><td>${r.profile.age}</td><td>${r.profile.gender}</td></tr>`).join('')}</tbody>`;
}

$('#refreshAnalysis').addEventListener('click',async()=>{
  await syncResponses();
  renderAnalysis();
  notify('Analiz sonuçları güncellendi.');
});

$('#clearResponses').addEventListener('click',async()=>{
  if(!getResponses().length){notify('Silinecek kayıt yok.');return}
  if(confirm('Yerel önbellek temizlensin mi? (Google E-Tablodaki ana veriler korunur)')){
    saveLocalResponses([]);
    await syncResponses();
    renderResponses();
    renderAnalysis();
    updateOverview();
    notify('Yerel önbellek temizlendi.');
  }
});

$('#exportCsv').addEventListener('click',()=>{
  const data=getResponses();
  if(!data.length){notify('Dışa aktarılacak kayıt bulunmuyor.');return}
  const head=['Tarih','Kullanim sikligi','Favori uygulama','Yas','Cinsiyet',...PAIRS.map(([i,j])=>`${CRITERIA[i][1]}-${CRITERIA[j][1]}`),...APPS.flatMap(a=>CRITERIA.map(c=>`${a}-${c[1]}`))];
  const rows=data.map(r=>[r.createdAt,r.profile.frequency,r.profile.favorite,r.profile.age,r.profile.gender,...r.pairs,...r.ratings.flat()]);
  const csv='\uFEFF'+[head,...rows].map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(';')).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download='fooddecision-anket-yanitlari.csv';
  a.click();
  URL.revokeObjectURL(url);
  notify('CSV dosyası indirildi.');
});

renderStatic();
updateProgress();
syncResponses().then(()=>updateOverview());