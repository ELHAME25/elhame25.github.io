import {installUpdates} from './updates.mjs?v=50e6fde898dca20e';
import {personalRate,mortgageRate,financingDeductions,personalClasses} from './pricing.mjs?v=c762c1aec6418e65b';
import {stages,approvalDraws} from './draws.mjs?v=d697f464270110f1';
import {ranks,validateBirth,hijriDate,gregorianToHijri,calculatePersonal,calculate,mortgageWindow,estimatePension,propertyFunding} from './engine.mjs?v=0b0ed707bc493807';
import {prepareReport,downloadReport,shareReport,invalidateReport} from './pdf.mjs?v=2010e1a013c6bf5e';
const $=id=>document.getElementById(id), num=id=>readAmount($(id).value);
const companyMode=new URLSearchParams(window.location.search).get('company')==='1';
const companyIdentity={advisor:'خالد الماطر',phone:'0550813332'};
function applyCompanyIdentity(){
 if(!companyMode)return;
 for(const [id,value] of Object.entries(companyIdentity)){
  const field=$(id);
  field.value=value;
  field.readOnly=true;
 }
}
if(companyMode){
 document.querySelector('.wordmark').href='?company=1';
 document.querySelectorAll('[data-property]:not([data-property="ready"])').forEach(button=>button.remove());
}
applyCompanyIdentity();
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:0});
function normalizeNumericValue(value,integer=false,precision=null){
 let digits=String(value).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٬/g,'');
 if(integer)return digits.replace(/\D/g,'');
 digits=digits.replace(/٫/g,'.');
 if(/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(digits.trim()))digits=digits.replace(/,/g,'');
 digits=digits.replace(/,/g,'.').replace(/[^0-9.]/g,'');
 const [whole,...parts]=digits.split('.');let fraction=parts.join('');if(precision!==null)fraction=fraction.slice(0,precision);
 return whole+(parts.length?'.'+fraction:'');
}
function readAmount(value){return Number(normalizeNumericValue(value))||0;}
function normalizePercentage(value){return normalizeNumericValue(value,false,2);}
function normalizeSalary(input){
 const value=input.value;
 const clean=text=>{
  const normalized=normalizeNumericValue(text.replace(/,/g,'').replace(/،/g,'.'));
  return normalized===''?'':Math.floor(Number(normalized)||0).toLocaleString('en-US');
 };
 const formatted=clean(value);
 if(formatted===value)return;
 const start=input.selectionStart,end=input.selectionEnd;
 input.value=formatted;
 const caret=position=>{
  const count=normalizeNumericValue(value.slice(0,position),true).length;
  let seen=0;
  for(let i=0;i<formatted.length;i++)if(/\d/.test(formatted[i])&&++seen===count)return i+1;
  return count?formatted.length:0;
 };
 if(typeof start==='number'&&typeof end==='number')input.setSelectionRange(caret(start),caret(end));
}
function normalizeNumericField(input){
 if(['salary','basic'].includes(input.id))return normalizeSalary(input);
 const mode=input.dataset?.number;const percentage=input.hasAttribute?.('data-percentage');if(!mode&&!percentage)return;
 const monetary=mode==='decimal'&&!percentage&&input.id!=='rate';
 const clean=value=>{const normalized=percentage?normalizePercentage(value):normalizeNumericValue(monetary?String(value).replace(/,/g,''):value,mode==='integer');return monetary&&normalized!==''&&Number.isFinite(Number(normalized))?Math.round(Number(normalized)).toLocaleString('en-US'):normalized;};
 const value=input.value,next=clean(value);if(next===value)return;
 const start=input.selectionStart,end=input.selectionEnd;input.value=next;
 if(typeof start==='number'&&typeof end==='number'){const caret=pos=>{if(!monetary)return clean(value.slice(0,pos)).length;const count=normalizeNumericValue(value.slice(0,pos)).replace(/\D/g,'').length;let seen=0;for(let i=0;i<next.length;i++)if(/\d/.test(next[i])&&++seen===count)return i+1;return count?next.length:0;};input.setSelectionRange?.(caret(start),caret(end));}
}
function durationYears(months){const years=Math.floor(months/12),rest=months%12;const parts=[];if(years)parts.push(years===1?'سنة واحدة':years===2?'سنتان':years+' '+(years<=10?'سنوات':'سنة'));if(rest)parts.push(rest===1?'شهر واحد':rest===2?'شهران':rest+' '+(rest<=10?'أشهر':'شهرًا'));return parts.join(' و')||'0 شهر';}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const supportChoice=()=>state.property==='land'||$('supportStatus').value==='none'?'none':state.property==='self'?'monthly':$('support').value;
const fundingAmount=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2})+' ريال';
const money=n=>`<span class="amount" dir="ltr">${fmt(n)}</span> <span class="currency">ريال</span>`;
const state={supportKind:'monthly',product:'personal',property:'ready',secondProperty:false,resident:false,rates:{personal:'',mortgage:''},methods:{personal:'max',fixed:'max',flex:'max'},requests:{personal:'',fixed:'',flex:''},afterDeduction:null,second:null,fixedBefore:null,fixedAfter:null,term:null,afterMonths:null,durationMode:'maximum',quote:null,manualMode:'approval',personalTerm:60,personalKind:null,rateModes:{personal:'auto',mortgage:'auto'},manualRates:{personal:'',mortgage:''},settlements:{buyout:'',refinance:''}};
$('rank').innerHTML=Object.keys(ranks).map(r=>`<option>${r}</option>`).join('');
$('termYears').innerHTML='<option value="">المدة القصوى</option><option value="custom" disabled>مدة بالأشهر</option>'+[5,10,15,20,25,30].map(year=>`<option value="${year*12}">${durationYears(year*12)}</option>`).join('');
function addDebt(){if($('debts').children.length>=1)return;const row=document.createElement('div');row.className='debt-row';row.innerHTML='<label>قسط الالتزام<input class="debt-amount" type="text" min="0" step=".01" inputmode="decimal" data-number="decimal" dir="ltr" lang="en" autocomplete="off"></label><label>المدة المتبقية بالأشهر<input class="debt-months" type="text" min="1" inputmode="numeric" data-number="integer" dir="ltr" lang="en" autocomplete="off"></label><button type="button" class="remove-button" aria-label="حذف الالتزام">×</button>';row.querySelector('button').onclick=()=>{row.remove();update()};$('debts').append(row);update();}
function contractMode(){
 if(!['fixed','flex'].includes(state.product))return 'manual';
 if($('existingPersonal').checked)return 'existing';
 return state.quote?.personal>0&&state.quote?.months>0&&$('includePersonal').checked?'computed':'manual';
}
function syncContractControls(){
 const mode=contractMode(),hasRow=$('debts').children.length>0;
 $('addDebt').hidden=mode!=='manual'||hasRow;
 $('addDebt').disabled=mode!=='manual'||hasRow;
 $('debts').hidden=mode!=='manual';
 $('existingPersonal').closest('label').hidden=mode==='computed'||mode==='manual'&&hasRow;
}
function debts(){return contractMode()==='manual'?[...$('debts').children].slice(0,1).map(r=>({amount:readAmount(r.querySelector('.debt-amount').value),months:Number(r.querySelector('.debt-months').value)||0})):[];}
function base(){
 const birthHijri=$('birth').value;
 const converted=state.convertedBirth;
 const birthConverted=!!converted&&converted.hijri===birthHijri;
 const birth=birthConverted?converted.gregorian:birthHijri.length!==10?null:
  isGregorianDate(birthHijri)?gregorianToHijri(birthHijri).gregorian:hijriDate(birthHijri);
 return {income:num('salary'),birth,birthHijri,birthConverted,today:new Date().toISOString().slice(0,10),sector:$('sector').value,rank:$('rank').value,pilot:$('pilot').checked,credit:$('hasCards').checked?num('credit'):0,debts:debts().filter(d=>d.amount>0&&d.months>0)};
}
function personal(x,maximum=false){if(!state.personalKind)throw Error('اختر نوع التمويل الشخصي.');return calculatePersonal({...x,personalKind:state.personalKind,settlement:state.personalKind==='new'?0:num('settlement'),term:maximum?60:state.personalTerm,margin:Number(state.rates.personal),method:maximum?'max':state.methods.personal,request:readAmount(state.requests.personal)});}
const metric=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
function identity(debtBuyout=false){
 const requirements=debtBuyout?'<section class="reportRequirements" hidden><h3>المتطلبات</h3><p>• إثبات مديونية وعدم ممانعة من البنك الحالي\n• كشف حساب 3 أشهر\n• تعريف راتب</p></section>':'';
 const notes=[...$('noteRows').querySelectorAll('input')].map(input=>input.value.trim()).filter(Boolean).join('\n');
 return `<div class="reportDisclaimer"><p>المعلومات الواردة أعلاه هي معلومات مبدئية وقدمت للعميل بناءً على طلبه والمعلومات المقدمة منه.</p><p>التفاصيل والمبالغ النهائية للتمويل الفعلي يتم تحديدها عند استيفاء كامل المستندات المطلوبة وبعد التحقق من السجل الائتماني للعميل.</p></div>${requirements}${notes?`<section class="reportNotes"><h3>الملاحظات</h3><p>${esc(notes)}</p></section>`: ''}<dl class="reportIdentity">${$('advisor').value?metric('مسؤول المبيعات',esc($('advisor').value)):''}${$('phone').value.length>1?metric('رقم الجوال',esc($('phone').value)):''}</dl>`;}

const ordinals=['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة'];
function periods(rows,isPersonal=false,monthly=0,quote={}){
 if(isPersonal)return '';
 const bands=[];
 for(const row of rows){const last=bands.at(-1);if(state.product==='fixed'&&last&&row.label!=='خلال الإنشاء'&&last.label!=='خلال الإنشاء'&&(last.phase===3)===(row.phase===3)&&Math.abs(last.payment-row.payment)<.005&&last.end+1===row.start){last.end=row.end;}else bands.push({...row});}
 const labels=r=>r.label==='خلال الإنشاء'?'القسط الميسر خلال الإنشاء':state.resident&&(state.product==='fixed'||r.phase!==1)?'القسط العقاري حتى نهاية التمويل':state.product==='fixed'?(r.phase===3?'قسط العقاري بعد التقاعد':'قسط العقاري إلى التقاعد'):r.phase===1?'قسط العقاري خلال فترة الشخصي':r.phase===2?'قسط العقاري إلى التقاعد':'قسط العقاري بعد التقاعد';
 const line=(label,amount,months,percent=null,total=false)=>`<tr${total?' class="period-total"':''}><td>${label}${percent!==null?` <small class="ratio-chip">${Number(percent.toFixed(2))}%</small>`:''}</td><td class="payment-cell">${money(amount,label==='الدعم الشهري')}</td><td class="duration-cell">${months?months+' شهر':'—'}</td></tr>`;
 const personalRows=rows.filter(r=>r.personal>0),first=personalRows[0];
 const personalLength=personalRows.reduce((sum,r)=>sum+r.end-r.start+1,0);
 let lines=first?line('قسط الشخصي',first.personal,personalLength):'';
 lines+=bands.map((r,i)=>{const months=r.end-r.start+1,total=first?first.payment+first.personal:0,base=first?.phase===3?quote.pension:num('salary');const later=state.product==='fixed'&&first&&r.start<=personalLength&&r.end>personalLength?rows.find(row=>row.start>personalLength&&row.phase===r.phase||row.start>personalLength&&row.phase===2&&r.phase===1):null,rateRow=later||r,rateBase=rateRow.phase===3?quote.pension:num('salary'),rate=rateBase>0?(state.product==='fixed'?rateRow.payment:rateRow.payment+rateRow.personal+rateRow.obligations)/rateBase*100:0;return line(labels(r),r.payment,months,state.product==='fixed'?rate:r.phase===1&&first&&!later?null:rate)+(i===0&&first?line('إجمالي استقطاع الفترة الأولى',total,personalLength,base>0?total/base*100:0,true):'');}).join('');
 const cardCommitment=Number(quote.credit)||0,otherObligations=Math.max(0,(rows[0]?.obligations||0)-cardCommitment);
 if(otherObligations>0)lines+=line('الالتزامات الشهرية',otherObligations,null);
 if(cardCommitment>0)lines+=line('التزام البطاقات',cardCommitment,null);
 if(monthly)lines+=line('الدعم الشهري',monthly,Math.min(240,rows.at(-1).end));
 return `<h3 class="report-section-title">الأقساط</h3><table class="schedule desktop-schedule repayment-table repayment-list"><tbody>${lines}</tbody></table>`;
}

function stageTable(r){const payments=(d,row)=>{const values=d.installments.filter(p=>p.month>=row.start&&p.month<=row.end).map(p=>p.payment);if(!values.length)return '—';const lo=Math.min(...values),hi=Math.max(...values);return money(hi)+(hi-lo>.01?`<small> – ${fmt(lo)}</small>`:'');};return `<h3 class="report-section-title">دفعات البناء الذاتي</h3><div class="construction-cards">${stages.map((s,i)=>`<article class="construction-card"><div class="phase-card-top"><h4>الدفعة ${s[0]} · ${s[1]}%</h4><strong>${money(r.draws[i].amount)}</strong></div><div class="draw-payments">${r.rows.map((row,j)=>`<div><span>قسط الفترة ${ordinals[j]||j+1}</span><b>${payments(r.draws[i],row)}</b></div>`).join('')}</div><details><summary>مرحلة البناء</summary><p>${s[2]}</p><p>${s[3]}</p></details></article>`).join('')}</div><div class="table-scroll"><table class="schedule constructionTable"><thead><tr><th>الدفعة</th><th>النسبة</th><th>مبلغ الدفعة</th>${r.rows.map((row,j)=>`<th>قسط الفترة ${ordinals[j]||j+1}</th>`).join('')}</tr></thead><tbody>${stages.map((s,i)=>`<tr><td>${s[0]}</td><td>${s[1]}%</td><td>${money(r.draws[i].amount)}</td>${r.rows.map(row=>`<td>${payments(r.draws[i],row)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}

function render(r,isPersonal){const title=isPersonal?{new:'التمويل الشخصي',buyout:'شراء مديونية',refinance:'إعادة تمويل'}[state.personalKind]:'تمويل عقاري';const atMax=isPersonal?state.methods.personal==='max':state.product==='flex'?(state.methods.flex||'max')==='max'&&(state.second===null||state.second===r.beforeRate)&&(state.afterDeduction===null||state.afterDeduction===r.afterCap):state.methods.fixed==='max'&&state.fixedBefore===null&&state.fixedAfter===null;let metrics='';
 if(!isPersonal&&r.propertyValue&&state.property!=='self')metrics+=metric(state.property==='lien'?'القيمة السوقية للعقار':state.property==='land'?'سعر الأرض':'سعر العقار / الوحدة',money(r.propertyValue));
 metrics+=metric(atMax&&(state.property==='self'||!r.propertyValue||r.priceEstimated)?'الحد الأعلى للتمويل':'مبلغ التمويل',money(r.net));
 if(!isPersonal){
  if(r.packageAmount&&state.property!=='lien')metrics+=metric('دعم الدفعة المقدمة',fundingAmount(r.packageAmount));
  if(r.propertyValue&&!['lien','self'].includes(state.property)){
   if(r.clientInitialDownPayment>=.005)metrics+=metric('الدفعة الإلزامية من العميل',fundingAmount(r.clientInitialDownPayment));
   if(r.extraDownPayment>=.005)metrics+=metric('الدفعة الإضافية الاختيارية',fundingAmount(r.extraDownPayment));
  }
 }
 metrics+=metric('مدة التمويل',durationYears(r.months))+metric('نسبة هامش الربح السنوي',(isPersonal?state.rates.personal:state.rates.mortgage)+'%')+metric('إجمالي التمويل',money(r.total))+metric('إجمالي الربح',money(r.profit));
 const firstRow=r.rows[0],actualRate=isPersonal?r.personal/num('salary')*100:(state.product==='fixed'?firstRow.payment:firstRow.payment+firstRow.personal+firstRow.obligations)/(firstRow.phase===3?r.pension:num('salary'))*100;
 metrics+=metric('نسبة الاستقطاع',Number(actualRate.toFixed(2))+'%');
 const settlement=isPersonal&&state.personalKind!=='new'?num('settlement'):0;
 const cash=financingDeductions(r.net,isPersonal?'personal':'mortgage',settlement);
 metrics+=metric('الرسوم الإدارية شاملة الضريبة',money(cash.fee+cash.vat));
 if(isPersonal)metrics+=metric('صافي التمويل بعد الرسوم والضريبة',money(cash.afterFees));
 if(isPersonal&&state.personalKind!=='new'&&settlement>0)metrics+=metric(state.personalKind==='buyout'?'إجمالي مديونية البنك الآخر':'المبلغ المتبقي من العقد الحالي',money(settlement))+metric('صافي التمويل بعد سداد المديونية',money(cash.netCash));
 if(isPersonal)metrics+=`<div class="personal-installment-row"><dt>القسط الشهري</dt><dd>${money(r.personal)}</dd></div>`;
 const reportHtml=`<div class="reportHead"><h2>حسبة العميل / ـة : ${esc($('clientName').value)}</h2><span class="product-title">${title}</span></div><div class="reportColumns"><dl class="resultMetrics">${metrics}</dl><div class="periods-block"><div class="periods-output">${periods(r.rows,isPersonal,r.monthlySupport||0,r)}</div></div></div><div class="reportExtras">${!isPersonal&&state.property==='self'?stageTable(r):''}${identity(isPersonal&&state.personalKind==='buyout')}</div>`;const existing=$('report').querySelector('#reportControls');if(['fixed','flex'].includes(state.product)&&existing?.id==='reportControls'){const temp=document.createElement('div');temp.innerHTML=reportHtml;for(const selector of ['.reportHead','.resultMetrics','.periods-output','.reportExtras'])$('report').querySelector(selector).innerHTML=temp.querySelector(selector).innerHTML;}else $('report').innerHTML=reportHtml;if(isPersonal&&state.personalKind!=='new'&&settlement===0){$('settlementHint').textContent=state.personalKind==='buyout'?'الرجاء إدخال إجمالي مديونية البنك الآخر لإظهار صافي التمويل بعد السداد.':'الرجاء إدخال المبلغ المتبقي من العقد الحالي لإظهار صافي التمويل بعد السداد.';$('settlementHint').hidden=false;}prepareReport($('report'));}

function refreshChoiceRates(){document.querySelectorAll('[data-personal-kind]').forEach(button=>{const rate=button.querySelector('.product-rate');let value='';if(button.dataset.personalKind===state.personalKind&&num('salary')>0){try{value=state.rateModes.personal==='manual'?state.rates.personal:String(personalRate($('sector').value,num('salary'),state.personalKind));}catch{}}rate.textContent=value===''?'':value+'%';rate.hidden=value==='';});}

function updateFundingPreview(mortgage){
 $('firstDownPaymentTotal').hidden=true;$('downPaymentBreakdown').hidden=true;$('extraDownPaymentField').hidden=true;$('fundingExplanation').hidden=true;const hint=$('propertyFundingHint');
 hint.hidden=!mortgage||state.property==='self'||!(state.property==='lien'||state.property==='land'||state.secondProperty||state.resident||$('supportStatus').value==='supported');
 if(!hint.hidden){const ratio=propertyFunding({type:state.property,secondProperty:state.secondProperty,resident:state.resident}).propertyRatio;hint.innerHTML=state.property==='lien'?'التمويل حتى <bdi dir="ltr">80%</bdi> من سعر العقار':'الدفعة الأولى <bdi dir="ltr">'+Math.round((1-ratio)*100)+'%</bdi> · التمويل حتى <bdi dir="ltr">'+Math.round(ratio*100)+'%</bdi>';}
 $('propertyValueLabel').textContent=state.property==='lien'?'القيمة السوقية للعقار':state.property==='land'?'سعر الأرض':'سعر العقار / الوحدة';
 $('clientDownPaymentLabel').textContent='الدفعة المقدمة من العميل';
 if(!mortgage||state.property==='self'||!$('supportStatus').value||($('supportStatus').value==='supported'&&!['monthly','package'].includes($('support').value)))return;
 const funding=propertyFunding({type:state.property,secondProperty:state.secondProperty,resident:state.resident,property:num('propertyValue'),income:num('salary'),support:supportChoice(),packageReceived:false,extraDownPayment:state.property!=='lien'&&num('propertyValue')>0?num('extraDownPayment'):0});
 if(!funding.propertyValue||state.property==='lien')return;
 $('downPaymentBreakdown').hidden=false;$('extraDownPaymentField').hidden=false;
 $('packageBreakdownField').hidden=!funding.packageAmount;
 $('packageBreakdownValue').textContent=fmt(funding.packageAmount)+' ريال';
 renderFunding(funding);
}
function renderFunding(funding){
 $('clientDownPaymentValue').textContent=fundingAmount(funding.clientDownPayment);
 $('firstDownPaymentValue').textContent=fundingAmount(funding.packageAmount+funding.clientDownPayment);
 $('firstDownPaymentTotal').hidden=false;
 const explain=funding.borrowingCapacity!==undefined&&funding.clientInitialDownPayment>=.005;
 $('fundingExplanation').hidden=true;
 if(!explain)return;
 const lines=[
  ['حد تمويل العميل',funding.borrowingCapacity],
  [(state.property==='land'?'سقف تمويل الأرض (':'سقف تمويل الوحدة (')+Math.round(funding.propertyRatio*100)+'%)',funding.propertyValue*funding.propertyRatio],
  ['الدفعة الأولى الأساسية',funding.initialDownPayment],
  ...(funding.packageAmount?[['دعم الدفعة المقدمة',funding.packageAmount]]:[]),
  ['الدفعة الإلزامية على العميل',funding.clientInitialDownPayment],
 ];
 $('fundingExplanation').innerHTML=lines.map(([label,amount])=>'<div><dt>'+label+'</dt><dd>'+fundingAmount(amount)+'</dd></div>').join('');
}
function requestLabel(){return state.methods[state.product]==='payment'?(state.product==='flex'?'القسط العقاري المطلوب للفترة الثانية':state.product==='fixed'?'القسط العقاري المطلوب':'القسط المطلوب'):'مبلغ التمويل المطلوب';}
function refreshClearButtons(){
 document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=button]),textarea').forEach(input=>{
  let host=input.parentElement;
  const name=document.getElementById(input.getAttribute('aria-labelledby'))?.textContent.trim()||input.getAttribute('aria-label')||input.labels?.[0]?.textContent.trim()||'القيمة';
  if(!host?.classList.contains('input-control')){
   if(!input.hasAttribute('aria-label')&&!input.hasAttribute('aria-labelledby'))input.setAttribute('aria-label',name);
   host=document.createElement('span');host.className='input-control';input.parentNode.insertBefore(host,input);host.append(input);
   const button=document.createElement('button');button.type='button';button.className='clear-field';button.textContent='×';button.title=input.closest('.note-row')?'حذف الملاحظة':'مسح';button.setAttribute('aria-label','مسح '+name);
   button.onclick=e=>{e.preventDefault();e.stopPropagation();
    const note=input.closest('.note-row');
    if(note){
     const next=note.nextElementSibling?.querySelector('input')||note.previousElementSibling?.querySelector('input');
     note.remove();
     const focus=next||addNote();
     numberNotes();
     update();
     focus.focus();
     return;
    }
    input.value='';input.focus();input.dispatchEvent(new Event('input',{bubbles:true}));};host.append(button);
  }
  host.querySelector('.clear-field').setAttribute('aria-label',(input.closest('.note-row')?'حذف ':'مسح ')+name);
  host.querySelector('.clear-field').hidden=input.hidden||input.readOnly||input.disabled||input.value===''&&!input.closest('.note-row')||input.id==='phone'&&input.value==='0';
 });
 document.querySelectorAll('[data-method="max"]').forEach(button=>button.hidden=state.product!=='personal');
 $('resetRequest').hidden=!(['fixed','flex'].includes(state.product)&&state.methods[state.product]!=='max'&&$('resultPanel').hidden);
}
function update(){try{syncChoiceButtons();renderCalculation();}finally{syncContractControls();refreshClearButtons();}}
function renderCalculation(){$('rateError').hidden=true;const chooseMethod=(['fixed','flex'].includes(state.product)||state.product==='personal'&&!!state.personalKind)&&!!state.methodReady?.[state.product]&&num('salary')>0&&$('birth').value.replace(/\D/g,'').length===8;$('methodPanel').hidden=!chooseMethod;$('methodControls').hidden=!chooseMethod;$('requestField').hidden=!chooseMethod||state.methods[state.product]==='max';$('requestLabel').textContent=requestLabel();const editingReport=['secondRate','afterRate'].includes(document.activeElement?.id);if(!editingReport)$('adjustPanel').append($('reportControls'));$('reportControls').hidden=!['fixed','flex'].includes(state.product);$('settlementHint').hidden=true;invalidateReport();if(!editingReport)$('report').innerHTML='';const mortgage=['fixed','flex'].includes(state.product),manual=state.product==='manual';document.querySelector('.client-panel').hidden=manual;$('personalProductPanel').hidden=manual||mortgage||(!state.personalKind||state.personalKind==='new');$('personalProductOptions').hidden=manual||mortgage;$('personalTermField').hidden=manual||mortgage;$('rateProduct').textContent=mortgage?'':({new:'شخصي جديد',buyout:'شراء مديونية',refinance:'إعادة تمويل'}[state.personalKind]||'');$('settlementField').hidden=!state.personalKind||state.personalKind==='new';$('settlementLabel').textContent=state.personalKind==='buyout'?'إجمالي مديونية البنك الآخر':'المبلغ المتبقي من العقد الحالي';const rateKey=mortgage?'mortgage':'personal';$('manualRate').checked=state.rateModes[rateKey]==='manual';$('rate').readOnly=state.rateModes[rateKey]!=='manual';$('supportStatusField').hidden=!mortgage;$('supportKindField').hidden=!mortgage||$('supportStatus').value!=='supported';$('rateField').classList?.toggle('mortgage-rate-field',mortgage);$('rateField').hidden=mortgage?!$('supportStatus').value:!state.personalKind;$('rateTitle').hidden=!mortgage&&state.rateModes.personal==='auto';$('rate').hidden=!mortgage&&state.rateModes.personal==='auto';refreshChoiceRates();$('mortgageConfig').hidden=!mortgage;$('commitmentsPanel').hidden=!mortgage;$('manualPanel').hidden=!manual;$('rankField').hidden=$('sector').value!=='military';$('pilotField').hidden=$('sector').value!=='military';$('retirementField').hidden=$('sector').value==='retired';$('retirementFields').hidden=!mortgage||$('sector').value==='retired'||$('retirement').value!=='after';$('offplanFields').hidden=!mortgage||state.property!=='offplan';$('constructionFields').hidden=!$('useConstruction').checked;updateFundingPreview(mortgage);$('salaryLabel').textContent=$('sector').value==='retired'?'الراتب التقاعدي':'الراتب';$('creditEntry').hidden=!$('hasCards').checked;$('creditOutput').hidden=!$('hasCards').checked||!num('credit');$('creditOutput').textContent=`التزام البطاقات ${fmt(num('credit')*.05)} ريال`;$('message').hidden=true;if(!editingReport)$('resultPanel').hidden=true;$('quickResult').hidden=true;$('adjustPanel').hidden=true;if(!editingReport)$('afterAdjust').hidden=true;
if(manual){$('manualShare').disabled=true;renderManual();$('manualShare').disabled=$('resultPanel').hidden;return;}
const classMaximum=personalClasses[$('sector').value]?.months??60;if(state.personalTerm>classMaximum){state.personalTerm=classMaximum;$('personalTerm').value=String(classMaximum);}$('personalTerm').max=classMaximum;
let x;$('birthError').hidden=true;$('birth').removeAttribute('aria-invalid');try{x=base();if(x.birth)validateBirth(x);}catch(e){$('birthError').textContent=e.message;$('birthError').hidden=false;$('birth').setAttribute('aria-invalid','true');$('term').value='';$('durationSummary').hidden=true;$('pension').textContent='—';$('personalCommitment').hidden=true;state.quote=null;return;}
if(mortgage&&x.sector==='unapproved'&&x.income>0&&x.income<15000){state.quote=null;showError('الحد الأدنى للراتب للتمويل العقاري لجهة غير معتمدة هو 15,000 ريال.');return;}
let personalPricingError='';if(x.income>0&&state.rateModes.personal==='auto'){try{state.rates.personal=String(personalRate(x.sector,x.income,state.personalKind));}catch(e){state.rates.personal='';personalPricingError=e.message;}}state.quote=null;if(x.income>0&&x.birth&&state.rates.personal!==''){try{state.quote=personal(mortgage?{...x,debts:[]}:x)}catch{}}
x.debts=debts().filter(d=>d.amount>0&&d.months>0);
$('existingFields').hidden=!$('existingPersonal').checked;$('personalCommitment').hidden=!mortgage||!state.quote||$('existingPersonal').checked;if(state.quote){$('personalCommitmentAmount').textContent=fmt(state.quote.personal)+' ريال';$('personalCommitmentTerm').textContent=state.quote.months+' شهر';}
if(mortgage&&x.birth){try{const w=mortgageWindow({...x,resident:state.resident,after:$('retirement').value==='after'});const post=$('sector').value==='retired'||$('retirement').value==='after';const total=state.durationMode==='maximum'||state.term===null?w.maxMonths:Math.min(Math.max(1,state.term),w.maxMonths);const work=Math.min(w.workLeft,total);$('term').max=w.maxMonths;$('term').readOnly=false;if(document.activeElement!==$('term')||num('term')>total)$('term').value=total;$('durationSummary').hidden=!post||!work||work===total;$('durationSummary').textContent='على رأس العمل: '+work+' شهر · بعد التقاعد: '+(total-work)+' شهر';$('termYears').querySelector('[value="custom"]').textContent=fmt(total)+' شهر';const preset=Array.from($('termYears').options).some(option=>option.value===String(total));$('termYears').value=state.durationMode==='maximum'||!preset?'custom':String(total);for(const option of $('termYears').options)if(option.value)option.disabled=option.value==='custom'||Number(option.value)>w.maxMonths;if(num('basic')&&$('hire').value){try{$('pension').textContent=fmt(estimatePension({...x,basic:num('basic'),hire:hireDate()}).pension)+' ريال'}catch{$('pension').textContent='—'}}else $('pension').textContent='—';}catch(e){showError(e.message);return;}}
$('rate').placeholder='';
if(mortgage&&(!$('supportStatus').value||($('supportStatus').value==='supported'&&!['monthly','package'].includes($('support').value)))){if(state.rateModes.mortgage==='auto'){state.rates.mortgage='';$('rate').value='';}return;}
if(x.income>0){if(!mortgage){$('rate').value=state.rates.personal;if(personalPricingError){showError(personalPricingError);return;}}else if(x.birth&&num('term')&&state.rateModes.mortgage==='auto'){try{state.rates.mortgage=String(mortgageRate(num('term'),supportChoice(),state.property,state.resident,state.product));$('rate').value=state.rates.mortgage;}catch(e){state.rates.mortgage='';$('rate').value='';showError(e.message);return;}}}if(!x.birth){$('term').value='';$('durationSummary').hidden=true;$('pension').textContent='—';return;}if(!x.income)return;if($('rate').value===''){showError('أدخل النسبة السنوية.');return;}if(num('settlement')<0&&state.product==='personal'&&state.personalKind!=='new'){showError('أدخل مبلغًا صحيحًا للمديونية.');return;}if(num('rate')<0){showError('أدخل نسبة سنوية صحيحة.');return;}if(debts().some(d=>(d.amount>0&&!d.months)||(d.months>0&&!d.amount))){showError('أكمل القسط والمدة المتبقية للالتزام.');return;}
try{let r;if(!mortgage){r=personal(x);const maxPersonal=personal(x,true);r.maximum=maxPersonal.net;$('personalTerm').max=maxPersonal.months;if(state.personalTerm>r.months)state.personalTerm=r.months;$('personalTerm').value=String(r.months);}else{const existing=$('existingPersonal').checked;if(existing&&(!num('existingPayment')||!num('existingMonths')))throw Error('أدخل القسط القائم والمدة المتبقية.');const included=!existing&&$('includePersonal').checked&&state.quote;if(state.product==='flex'&&!(existing&&num('existingPayment')>0&&num('existingMonths')>0)&&!(included&&state.quote.personal>0&&state.quote.months>0)&&!x.debts.some(d=>d.amount>0&&d.months>0)&&!(x.credit>0)){$('adjustPanel').append($('reportControls'));$('resultPanel').hidden=true;$('report').innerHTML='';showError('أدخل التزامًا قائمًا أو اختر العقاري الثابت.');return;}const construction=state.property==='offplan'&&$('useConstruction').checked;if(construction&&(!num('buildMonths')||$('constructionPayment').value===''))throw Error('أدخل فترة الإنشاء والقسط الميسر.');const y={...x,type:state.property,secondProperty:state.secondProperty,resident:state.resident,repayment:state.product==='fixed'?'fixed':'flex',support:supportChoice(),packageReceived:false,after:$('retirement').value==='after',term:num('term'),margin:num('rate'),basic:num('basic'),hire:hireDate(),personal:existing?num('existingPayment'):included?state.quote.personal:0,afterDeduction:state.product==='fixed'?state.fixedAfter:state.afterDeduction,personalMonths:existing?num('existingMonths'):included?state.quote.months:0,second:state.product==='fixed'?state.fixedBefore:state.second,property:state.property==='self'?0:num('propertyValue'),extraDownPayment:!['lien','self'].includes(state.property)&&num('propertyValue')>0?num('extraDownPayment'):0,buildMonths:construction?num('buildMonths'):0,constructionPayment:construction?num('constructionPayment'):0,draws:stages.map(s=>({share:s[1],month:1})),fixedMethod:state.methods.fixed,fixedRequest:readAmount(state.requests.fixed),flexMethod:state.methods.flex||'max',flexRequest:readAmount(state.requests.flex)};r=calculate(y);const actualDeduction=phase=>{const rows=r.rows.filter(row=>(phase===3?row.phase===3:state.product==='flex'?row.phase===2:row.phase!==3)&&row.label!=='خلال الإنشاء');const income=phase===3?r.pension:x.income;return rows.length&&income>0?Math.max(...rows.map(row=>(row.payment+row.personal+row.obligations)/income*100)):null;};state.lastSecondRate=actualDeduction(2);state.lastAfterRate=actualDeduction(3);if(state.product==='fixed'){r.second=Number((state.lastSecondRate??r.second).toFixed(2));r.afterRate=Number((state.lastAfterRate??r.afterRate).toFixed(2));}if(r.propertyValue&&!['lien','self'].includes(state.property))renderFunding(r);if(state.product==='flex'&&((state.second!==null&&state.second!==r.beforeRate)||(state.afterDeduction!==null&&state.afterDeduction!==r.afterCap)))r.maximum=calculate({...y,second:null,afterDeduction:null,flexMethod:'max',flexRequest:0}).net;const fixed=state.product==='fixed';const splitFixed=fixed&&r.work>0&&r.retired>0;const workingDeduction='نسبة الاستقطاع'+(splitFixed?' قبل التقاعد':'');const pensionDeduction='نسبة الاستقطاع'+(splitFixed?' بعد التقاعد':'');$('firstRate').hidden=true;$('secondTitle').textContent=fixed?'تعديل '+workingDeduction:'تعديل نسبة استقطاع الفترة الثانية';$('secondLabel').textContent=fixed?workingDeduction+' %':'استقطاع الفترة الثانية إلى سن التقاعد %';$('afterTitle').textContent=fixed?'تعديل '+pensionDeduction:'تعديل نسبة استقطاع الفترة الثالثة';$('afterLabel').textContent=fixed?pensionDeduction+' %':'استقطاع الفترة الثالثة بعد التقاعد %';$('secondRateValue').textContent=(fixed?workingDeduction+' · ':'استقطاع الفترة الثانية إلى سن التقاعد · ')+r.second+'%';$('afterRateValue').textContent=(fixed?pensionDeduction+' · ':'استقطاع الفترة الثالثة بعد التقاعد · ')+r.afterRate+'%';if(state.product==='fixed'&&(state.fixedBefore!==null||state.fixedAfter!==null))r.maximum=calculate({...y,second:null,afterDeduction:null,fixedMethod:'max'}).net;$('firstRate').textContent='استقطاع الفترة الأولى'+(r.personal?' مع الشخصي':'')+' · '+r.beforeRate+'% · ثابت';$('secondRate').max=r.beforeRate;if(document.activeElement!==$('secondRate'))$('secondRate').value=r.second;}
$('afterAdjust').hidden=!mortgage||!r.retired;$('afterRate').max=r.afterCap??65;if(document.activeElement!==$('afterRate'))$('afterRate').value=r.afterRate??'';render(r,!mortgage);$('prepareShare').disabled=false;(state.methodReady??={})[state.product]=true;if(['personal','fixed','flex'].includes(state.product)){$('methodPanel').hidden=false;$('methodControls').hidden=false;}if(mortgage){const host=$('report').querySelector('.periods-block');if($('reportControls').parentElement!==host)host.append($('reportControls'));}$('quickAmount').textContent=fmt(r.net);$('quickMonths').textContent=r.months+' شهر';$('quickResult').hidden=!!state.reportInView;$('resultPanel').hidden=false;$('adjustPanel').hidden=true;$('secondAdjust').hidden=!mortgage||(state.product==='fixed'?!r.work:!r.rows.some(row=>row.phase===2));$('requestField').hidden=state.methods[state.product]==='max';$('requestLabel').textContent=requestLabel();}catch(e){showError(e.message);if(mortgage){if(editingReport){$('prepareShare').disabled=true;}else{$('adjustPanel').append($('reportControls'));$('resultPanel').hidden=true;$('report').innerHTML='';$('adjustPanel').hidden=true;$('secondAdjust').hidden=false;$('afterAdjust').hidden=$('retirement').value!=='after'&&$('sector').value!=='retired';}}if(!mortgage){$('adjustPanel').hidden=true;$('secondAdjust').hidden=true;$('requestField').hidden=state.methods[state.product]==='max';$('requestLabel').textContent=requestLabel();}}}
function showError(s){const local=['secondRate','afterRate'].includes(document.activeElement?.id);const target=local?$('rateError'):$('message');target.textContent=s;target.hidden=false;if(local)target.setAttribute('data-field',document.activeElement.id);if(local)$('message').hidden=true;}
function selectProduct(p){state.product=p;document.querySelectorAll('[data-product]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.product===p));$('rate').value=state.rates[p==='personal'?'personal':'mortgage'];$('request').value=state.requests[p]||'';document.querySelectorAll('[data-method]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.method===(state.methods[p]||'max')));update();}
document.querySelectorAll('[data-product]').forEach(b=>b.onclick=()=>selectProduct(b.dataset.product));document.querySelectorAll('[data-property]').forEach(b=>b.onclick=()=>{const previous=state.property;state.property=b.dataset.property;if(previous==='self'&&state.property!=='self'&&$('supportStatus').value==='supported')$('support').value=state.supportKind||'monthly';document.querySelectorAll('[data-property]').forEach(v=>v.setAttribute('aria-pressed',v===b));update()});document.querySelectorAll('[data-method]').forEach(b=>b.onclick=()=>{state.methods[state.product]=b.dataset.method;state.requests[state.product]='';$('request').value='';if(state.product==='fixed'){state.fixedBefore=null;state.fixedAfter=null;}if(state.product==='flex'){state.second=null;}document.querySelectorAll('[data-method]').forEach(v=>v.setAttribute('aria-pressed',v===b));update()});
$('addDebt').onclick=addDebt;document.querySelectorAll('[data-duration]').forEach(b=>b.onclick=()=>{state.durationMode=b.dataset.duration;state.term=null;state.afterMonths=null;document.querySelectorAll('[data-duration]').forEach(v=>v.setAttribute('aria-pressed',v===b));update()});$('resetSecond').onclick=()=>{state.methods[state.product]='max';state.requests[state.product]='';$('request').value='';document.querySelectorAll('[data-method]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.method==='max'));state.second=null;state.afterDeduction=null;state.fixedBefore=null;state.fixedAfter=null;update()};
$('resetRequest').onclick=()=>$('resetSecond').onclick();
function syncChoiceButtons(){
 if(state.property==='land'||state.resident||state.secondProperty){if($('supportStatus').value==='supported'){$('supportStatus').value='none';syncSupportSelection($('supportStatus'));}}
 $('supportToggle').disabled=state.property==='land';
 const self=state.property==='self';
 if(self&&$('supportStatus').value==='supported')$('support').value='monthly';
 $('propertyValueField').hidden=self;
 $('purchaseOptions').hidden=!['ready','offplan','land'].includes(state.property);
 for(const key of ['secondProperty','resident'])$(key+'Toggle').setAttribute('aria-checked',String(!!state[key]));
 const supported=$('supportStatus').value==='supported';
 $('supportToggle').setAttribute('aria-checked',String(supported));
 $('supportStatusText').textContent='مدعوم';
 document.querySelectorAll('[data-choice-target]').forEach(button=>{
  button.hidden=button.dataset.choiceTarget==='support'&&button.dataset.choiceValue==='package'&&self;
  button.setAttribute('aria-pressed',String($(button.dataset.choiceTarget).value===button.dataset.choiceValue));
 });
}
for(const key of ['secondProperty','resident'])$(key+'Toggle').onclick=()=>{
 const enabled=!state[key];
 state.secondProperty=false;
 state.resident=false;
 state[key]=enabled;
 if(enabled){$('supportStatus').value='none';syncSupportSelection($('supportStatus'));}
 update();
};
$('supportToggle').onclick=()=>{
 if(state.property==='land')return;
 $('supportStatus').value=$('supportStatus').value==='supported'?'none':'supported';
 syncSupportSelection($('supportStatus'));update();
};
document.querySelectorAll('[data-choice-target]').forEach(button=>button.onclick=()=>{
 const id=button.dataset.choiceTarget;
 $(id).value=button.dataset.choiceValue;syncSupportSelection($(id));
 if(id==='retirement'){state.term=null;state.afterMonths=null;}
 update();
});
function syncSupportSelection(target){
 if(target.id==='supportStatus'){if(target.value==='supported'){state.resident=false;state.secondProperty=false;}$('support').value=target.value==='none'?'':state.property==='self'?'monthly':state.supportKind||'monthly';state.rates.mortgage=state.rateModes.mortgage==='manual'?state.manualRates.mortgage:'';$('rate').value=state.rates.mortgage;}
 if(target.id==='support'&&['monthly','package'].includes(target.value))state.supportKind=target.value;
}
function formatDateInput(event){
 const input=event.target;
 let raw=input.value.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776);
 if(['birth','hire'].includes(input.id)){
  const iso=/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(raw);
  if(iso)raw=[iso[3],iso[2],iso[1]].map(part=>part.padStart(2,'0')).join('-');
  else if(event.inputType==='insertFromPaste'){
   const date=/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(raw);
   if(date)raw=[date[1],date[2],date[3]].map(part=>part.padStart(2,'0')).join('-');
  }
 }
 if(event.inputType==='deleteContentBackward'&&/^\d{2}(-\d{2})?$/.test(raw))raw=raw.slice(0,-1);
 const digits=raw.replace(/\D/g,'').slice(0,8);
 const formatted=digits.slice(0,2)+(digits.length>=2?'-':'')+digits.slice(2,4)+(digits.length>=4?'-':'')+digits.slice(4);
 if(input.value!==formatted)input.value=formatted;
}
function isGregorianDate(value){
 return /^\d{2}-\d{2}-\d{4}$/.test(value)&&Number(value.slice(-4))>=1700;
}
const convertedDateKeys={birth:'convertedBirth',hire:'convertedHire'};
function convertDate(id){
 const input=$(id),error=$(id+'Error');
 error.hidden=true;
 input.removeAttribute('aria-invalid');
 if(!isGregorianDate(input.value))return;
 try{
  const converted=gregorianToHijri(input.value);
  state[convertedDateKeys[id]]=converted;
  input.value=converted.hijri;
 }catch(e){
  error.textContent=e.message;
  error.hidden=false;
  input.setAttribute('aria-invalid','true');
 }
}
function hireDate(){
 const value=$('hire').value,converted=state.convertedHire;
 if(!value)return null;
 if(converted?.hijri===value)return converted.gregorian;
 return isGregorianDate(value)?gregorianToHijri(value).gregorian:hijriDate(value);
}
function addNote(value=''){
 const input=document.createElement('input');
 input.type='text';
 input.maxLength=4000;
 input.value=value;
 input.autocomplete='off';
 const row=document.createElement('div');
 row.className='note-row';
 row.append(input);
 $('noteRows').append(row);
 numberNotes();
 return input;
}
function numberNotes(){
 [...$('noteRows').querySelectorAll('input')].forEach((input,i)=>input.setAttribute('aria-label','الملاحظة '+(i+1)));
}
function resetNotes(values=[]){
 $('noteRows').replaceChildren();
 for(const value of values.length?values:[''])addNote(value);
}
$('addNote').onclick=()=>{const input=addNote();refreshClearButtons();input.focus();};
resetNotes();
function resetPersonalTermForSector(){
 state.personalTerm=personalClasses[$('sector').value]?.months??60;
 $('personalTerm').value=String(state.personalTerm);
}
document.addEventListener('input',e=>{normalizeNumericField(e.target);if(e.target.id==='sector')resetPersonalTermForSector();if(e.target.id==='phone'&&!e.target.value.startsWith('0'))e.target.value='0'+e.target.value;syncSupportSelection(e.target);if(e.target.matches('.hijri-input'))formatDateInput(e);
 if(['birth','hire'].includes(e.target.id)){
  state[convertedDateKeys[e.target.id]]=null;
  convertDate(e.target.id);
 }
 if(e.target.id==='rate'){const k=state.product==='personal'?'personal':'mortgage';state.rates[k]=e.target.value;state.manualRates[k]=e.target.value;}if(e.target.id==='manualRate'){const k=state.product==='personal'?'personal':'mortgage';state.rateModes[k]=e.target.checked?'manual':'auto';if(e.target.checked){if(state.manualRates[k]==='')state.manualRates[k]=state.rates[k];state.rates[k]=state.manualRates[k];$('rate').value=state.rates[k];}}if(e.target.id==='personalTerm')state.personalTerm=num('personalTerm');if(e.target.id==='term'){state.durationMode='manual';state.term=num('term');document.querySelectorAll('[data-duration]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.duration==='manual'));}if(e.target.id==='termYears'){state.durationMode=e.target.value?'manual':'maximum';state.term=e.target.value?Number(e.target.value):null;document.querySelectorAll('[data-duration]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.duration===state.durationMode));}if(e.target.id==='settlement'&&state.personalKind!=='new')state.settlements[state.personalKind]=e.target.value;if(e.target.id==='request')state.requests[state.product]=e.target.value;if(['secondRate','afterRate'].includes(e.target.id)){if(state.methods[state.product]!=='max'){if(e.target.id==='afterRate'&&state.lastSecondRate!=null)state[state.product==='fixed'?'fixedBefore':'second']=state.lastSecondRate;if(e.target.id==='secondRate'&&state.lastAfterRate!=null)state[state.product==='fixed'?'fixedAfter':'afterDeduction']=state.lastAfterRate;}state.methods[state.product]='max';state.requests[state.product]='';$('request').value='';document.querySelectorAll('[data-method]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.method==='max'));}if(e.target.id==='afterRate')state[state.product==='fixed'?'fixedAfter':'afterDeduction']=e.target.value===''?null:Number(e.target.value);if(e.target.id==='secondRate')state[state.product==='fixed'?'fixedBefore':'second']=e.target.value===''?null:Number(e.target.value);if(['birth','sector','rank','pilot','retirement'].includes(e.target.id)){state.term=null;state.afterMonths=null;}update()});document.addEventListener('change',e=>{if(e.target.id==='sector')resetPersonalTermForSector();syncSupportSelection(e.target);if(e.target.matches('select,input[type=checkbox]')){if(['sector','rank','pilot','retirement'].includes(e.target.id)){state.term=null;state.afterMonths=null;}update()}});
function addManual(){if($('manualRows').children.length>=4)return;const r=document.createElement('div');r.className='manual-row';r.innerHTML=`<div class="manual-row-head"><span>الدفعة</span><button class="remove-button" aria-label="حذف الدفعة">×</button></div><div class="config-grid">${[['amount','مبلغ الدفعة'],['payment','القسط'],['profit','ربح الدفعة']].map(([k,l])=>`<label>${l}<input data-manual="${k}" type="text" min="0" step=".01" inputmode="decimal" data-number="decimal" dir="ltr" lang="en" autocomplete="off"></label>`).join('')}</div>`;r.querySelector('button').onclick=()=>{r.remove();update()};$('manualRows').append(r);}
function renderApproval(){const amount=num('approvalAmount');if(!amount)return;if(amount<0){showError('أدخل مبلغ موافقة أكبر من صفر.');return;}const draws=approvalDraws(amount);$('report').innerHTML=`<div class="reportHead"><h2>حسبة العميل / ـة : ${esc($('manualClientName').value||$('clientName').value)}</h2><span class="product-title">تقرير دفعات البناء الذاتي</span></div><dl class="resultMetrics">${metric('مبلغ الموافقة',money(amount))}</dl><div class="approval-draws">${draws.map(d=>`<article><header><h3>الدفعة ${d.stage} <small>${d.share}%</small></h3><strong>${money(d.amount)}</strong></header><p>${d.works}</p><div>${d.release}</div></article>`).join('')}</div><table class="schedule constructionRules"><thead><tr><th>الدفعة</th><th>النسبة</th><th>المبلغ</th><th>الأعمال</th><th>الصرف</th></tr></thead><tbody>${draws.map(d=>`<tr><td>${d.stage}</td><td>${d.share}%</td><td>${money(d.amount)}</td><td>${d.works}</td><td>${d.release}</td></tr>`).join('')}</tbody></table>${identity()}`;$('resultPanel').hidden=false;prepareReport($('report'));}
function renderManual(){$('approvalField').hidden=state.manualMode!=='approval';$('manualRows').hidden=state.manualMode==='approval';$('manualTotals').hidden=state.manualMode==='approval';if(state.manualMode==='approval'){renderApproval();return;}const rows=[...$('manualRows').children].map((row,i)=>{row.querySelector('.manual-row-head span').textContent='الدفعة '+(i+1);const data=Object.fromEntries([...row.querySelectorAll('input')].map(v=>[v.dataset.manual,readAmount(v.value)]));return data}).filter(r=>r.amount||r.payment||r.profit);if(!rows.length&&!num('manualTotalAmount')&&!num('manualTotalProfit'))return;$('report').innerHTML=`<div class="reportHead"><div><h2>حسبة العميل / ـة : ${esc($('manualClientName').value||$('clientName').value)}</h2><span class="product-title">تقرير الدفعات</span></div></div><div class="draw-report-columns"><section class="client-draws"><h3 class="report-section-title">دفعات العميل</h3><dl class="resultMetrics">${metric('إجمالي مبلغ التمويل',money(num('manualTotalAmount')))+metric('إجمالي الأرباح',money(num('manualTotalProfit')))}</dl><div class="phase-cards">${rows.map((r,i)=>`<article class="phase-card"><div class="phase-card-top"><h4>الدفعة ${i+1}</h4><strong>${money(r.amount)}</strong></div><div class="phase-details"><span>القسط <b>${fmt(r.payment)}</b></span><span>ربح الدفعة <b>${fmt(r.profit)}</b></span></div></article>`).join('')}</div><table class="schedule desktop-schedule"><thead><tr><th>الدفعة</th><th>مبلغ الدفعة</th><th>القسط</th><th>ربح الدفعة</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td>${['amount','payment','profit'].map(k=>`<td>${money(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></section><section class="bank-draw-policy"><h3 class="report-section-title">آلية صرف الدفعات حسب سياسة البنك</h3><table class="schedule constructionRules"><thead><tr><th>المرحلة</th><th>النسبة</th><th>الأعمال</th><th>الصرف</th></tr></thead><tbody>${stages.map(s=>`<tr><td>${s[0]}</td><td>${s[1]}%</td><td>${s[2]}</td><td>${s[3]}</td></tr>`).join('')}</tbody></table></section></div>${identity()}`;$('resultPanel').hidden=false;prepareReport($('report'));}
$('download').onclick=()=>downloadReport($('report'));$('sharePdf').onclick=()=>shareReport($('report'));
for(let i=0;i<4;i++)addManual();update();

const openSharing=()=>{if($('resultPanel').hidden||(state.product==='manual'?$('manualShare').disabled:$('prepareShare').disabled))return;$('sharingDialog').showModal();prepareReport($('report'));};
for(const id of ['prepareShare','manualShare'])$(id).onclick=openSharing;$('closeSharing').onclick=()=>{finishKeyboard();$('sharingDialog').close();};
$('sharingDialog').addEventListener('close',()=>{$('keyboardBar').hidden=true;});
$('reportEnglish').onclick=()=>{const button=$('reportEnglish');button.setAttribute('aria-checked',String(button.getAttribute('aria-checked')!=='true'));prepareReport($('report'));};

$('viewResult').onclick=()=>$('resultPanel').scrollIntoView({behavior:'smooth',block:'start'});
$('newClient').onclick=()=>{$('reportEnglish').setAttribute('aria-checked','false');for(const id of ['manualTotalAmount','manualTotalProfit','settlement','approvalAmount','manualClientName','clientName','salary','birth','rate','basic','hire','credit','existingPayment','existingMonths','buildMonths','constructionPayment','propertyValue','extraDownPayment','advisor','request','secondRate','afterRate'])$(id).value='';resetNotes();$('extraDownPaymentField').open=false;state.convertedBirth=null;state.convertedHire=null;convertDate('hire');$('phone').value='0';applyCompanyIdentity();$('personalTerm').value='60';$('termYears').value='';$('rank').value=Object.keys(ranks)[0];$('existingPersonal').checked=false;$('hasCards').checked=false;$('includePersonal').checked=true;$('useConstruction').checked=false;$('sector').value='civil';$('retirement').value='before';$('support').value='monthly';$('supportStatus').value='none';$('pilot').checked=false;$('debts').replaceChildren();$('manualRows').replaceChildren();for(let i=0;i<4;i++)addManual();Object.assign(state,{supportKind:'monthly',methodReady:{},lastSecondRate:null,lastAfterRate:null,rates:{personal:'',mortgage:''},methods:{personal:'max',fixed:'max',flex:'max'},requests:{personal:'',fixed:'',flex:''},afterDeduction:null,second:null,fixedBefore:null,fixedAfter:null,term:null,afterMonths:null,durationMode:'maximum',quote:null,property:'ready',secondProperty:false,resident:false,manualMode:'approval',personalTerm:60,personalKind:null,rateModes:{personal:'auto',mortgage:'auto'},manualRates:{personal:'',mortgage:''},settlements:{buyout:'',refinance:''}});document.querySelectorAll('[data-property]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.property==='ready'));document.querySelectorAll('[data-duration]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.duration==='maximum'));document.querySelectorAll('[data-personal-kind]').forEach(b=>b.setAttribute('aria-pressed',false));document.querySelectorAll('[data-draw-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.drawMode==='approval'));selectProduct('personal');$('sharingDialog').close();window.scrollTo({top:0,behavior:'smooth'});};

document.querySelectorAll('[data-draw-mode]').forEach(b=>b.onclick=()=>{state.manualMode=b.dataset.drawMode;document.querySelectorAll('[data-draw-mode]').forEach(v=>v.setAttribute('aria-pressed',v===b));update();});

document.querySelectorAll('[data-personal-kind]').forEach(b=>b.onclick=()=>{state.personalKind=b.dataset.personalKind;$('settlement').value=state.settlements[state.personalKind]||'';document.querySelectorAll('[data-personal-kind]').forEach(v=>v.setAttribute('aria-pressed',v===b));update();});

if(typeof IntersectionObserver!=='undefined'){const reportObserver=new IntersectionObserver(entries=>{state.reportInView=entries[0].isIntersecting;$('quickResult').hidden=state.reportInView||$('resultPanel').hidden;},{threshold:0});reportObserver.observe($('resultPanel'));}

// Keep identity entry separate from calculation without resetting the current quote.
function showCalculationPage(open){
 state.calculationOpen=open;
 $('identityPanel').hidden=open;
 $('calculationPage').hidden=!open;
 window.scrollTo({top:0});
}
$('startCalculation').onclick=()=>showCalculationPage(true);$('startCalculation').disabled=false;
const resetClient=$('newClient').onclick;
$('newClient').onclick=()=>{$('reportEnglish').setAttribute('aria-checked','false');resetClient();showCalculationPage(false);$('clientName').focus();};

const keyboardSelector='input:not([readonly]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=hidden]),textarea,select';let keyboardInput=null;
function showKeyboardControl(input){if(input.id==='phone'){if(!input.value)input.value='0';if(input.value==='0')input.setSelectionRange(1,1);}keyboardInput=input;const bar=$('keyboardBar');const host=input.closest('dialog')||document.body;if(bar.parentElement!==host)host.append(bar);bar.hidden=false;positionKeyboardBar();}
document.addEventListener('focusin',e=>{if(e.target.matches(keyboardSelector))showKeyboardControl(e.target);else if(e.target!==$('keyboardDone'))$('keyboardBar').hidden=true;});
document.addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement?.matches(keyboardSelector)&&document.activeElement!==$('keyboardDone'))$('keyboardBar').hidden=true;},0));
function positionKeyboardBar(){const v=window.visualViewport;$('keyboardBar').style.bottom=(v?Math.max(8,window.innerHeight-v.height-v.offsetTop+8):8)+'px';}
function finishKeyboard(){keyboardInput?.blur();if(document.activeElement?.matches(keyboardSelector))document.activeElement.blur();keyboardInput=null;$('keyboardBar').hidden=true;}
$('keyboardDone').onpointerdown=e=>e.preventDefault();$('keyboardDone').onpointerup=finishKeyboard;$('keyboardDone').onclick=finishKeyboard;$('keyboardDone').ontouchend=e=>{e.preventDefault();finishKeyboard();};
if(window.visualViewport){window.visualViewport.addEventListener('resize',positionKeyboardBar);window.visualViewport.addEventListener('scroll',positionKeyboardBar);}

function captureUpdateDraft(){
 const fields=[...document.querySelectorAll('input[id],select[id],textarea[id]')].map(e=>({id:e.id,value:e.value,checked:e.checked}));
 const rows=id=>[...$(id).children].map(row=>[...row.querySelectorAll('input')].map(e=>e.value));
 const {quote,reportInView,...settings}=state;
 return {fields,notes:[...$('noteRows').querySelectorAll('input')].map(input=>input.value),debts:rows('debts'),draws:rows('manualRows'),settings,scroll:window.scrollY};
}
function restoreUpdateDraft(draft){
 if(!draft||!Array.isArray(draft.fields)||!draft.settings)return;
 $('debts').replaceChildren();for(const values of (draft.debts||[]).slice(0,1)){addDebt();[...$('debts').children].at(-1).querySelectorAll('input').forEach((e,i)=>e.value=values[i]??'');}
 $('manualRows').replaceChildren();for(const values of (draft.draws??Array.from({length:4},()=>[])).slice(0,4)){addManual();[...$('manualRows').children].at(-1).querySelectorAll('input').forEach((e,i)=>e.value=values[i]??'');}
 Object.assign(state,draft.settings,{quote:null});
 if(companyMode)state.property='ready';
 if(Object.hasOwn(draft.settings,'thirtyPercent')){
  state.resident=false;
  state.secondProperty=!!draft.settings.thirtyPercent;
 }else{
  state.resident=!!draft.settings.resident;
  state.secondProperty=!state.resident&&!!draft.settings.secondProperty;
 }
 delete state.thirtyPercent;
 state.methods.flex??='max';state.requests.flex??='';
 resetNotes(draft.notes??(draft.fields.find(f=>f.id==='notes')?.value||'').split(/\r?\n/));
 for(const f of draft.fields){const e=$(f.id);if(e){e.value=f.value;if(e.type==='checkbox'||e.type==='radio')e.checked=!!f.checked;}}
 convertDate('birth');convertDate('hire');
 for(const [selector,key,value] of [['[data-product]','product',state.product],['[data-property]','property',state.property],['[data-method]','method',state.methods[state.product]||'max'],['[data-duration]','duration',state.durationMode],['[data-draw-mode]','drawMode',state.manualMode],['[data-personal-kind]','personalKind',state.personalKind]])document.querySelectorAll(selector).forEach(b=>b.setAttribute('aria-pressed',b.dataset[key]===value));
 if(!draft.fields.some(f=>f.id==='supportStatus')){$('supportStatus').value=$('support').value==='none'?'none':'supported';state.supportKind=['monthly','package'].includes($('support').value)?$('support').value:'monthly';}
 if($('supportStatus').value==='supported'&&!['monthly','package'].includes($('support').value)){$('support').value='monthly';state.supportKind='monthly';}
 document.querySelectorAll('input[data-number],input[data-percentage]').forEach(normalizeNumericField);if(!$('phone').value)$('phone').value='0';applyCompanyIdentity();update();showCalculationPage(!!state.calculationOpen);window.requestAnimationFrame(()=>window.scrollTo({top:draft.scroll||0}));
}
if(typeof window.addEventListener==='function')installUpdates({capture:captureUpdateDraft,restore:restoreUpdateDraft});

