import {localizedReport} from './report-language.mjs?v=46f2b0ac3ce266a9';
const encoder=new TextEncoder();
const width=842,height=595,margin=26,scale=2;
let prepared=null;
function drawPages(report){
 const en=report.lang==='en',align=en?'left':'right',edgeX=en?margin:width-margin,t=(ar,english)=>en?english:ar;
 const onePage=!!report.querySelector('.periods-block');
 const pages=[];let canvas,ctx,usedHeight=height;
 const fresh=()=>{canvas=document.createElement('canvas');canvas.width=width*scale;canvas.height=(onePage?2200:height)*scale;ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.direction=en?'ltr':'rtl';ctx.textBaseline='middle';ctx.fillStyle='#230871';ctx.fillRect(margin,12,width-margin*2,3);};
 const save=()=>{let image=canvas;if(onePage){image=document.createElement('canvas');image.width=width*scale;image.height=height*scale;const out=image.getContext('2d');out.fillStyle='#fff';out.fillRect(0,0,image.width,image.height);const fit=Math.min(1,height/usedHeight),renderedWidth=width*scale*fit;out.drawImage(canvas,0,0,width*scale,usedHeight*scale,(image.width-renderedWidth)/2,0,renderedWidth,usedHeight*scale*fit);}pages.push(Uint8Array.from(atob(image.toDataURL('image/jpeg',.95).split(',')[1]),c=>c.charCodeAt(0)));};
 const font=(size=11,bold=false)=>{ctx.font=(bold?'bold ':'')+size+'px Arabic,Arial,sans-serif';};
 const write=(text,x,y,align= en?'left':'right',color='#302153')=>{ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(text,x,y);};
 const wrap=(text,w)=>{const out=[];for(const paragraph of text.split('\n')){let line='';for(const word of paragraph.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>w){out.push(line);line=word;}else line+=(line?' ':'')+word;}out.push(line);}return out;};
 const cell=(text,x,y,w,h,bg='',size=10,bold=false,align=en?'left':'right')=>{if(bg){ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);}ctx.strokeStyle='#dfe1e8';ctx.strokeRect(x,y,w,h);font(size,bold);const lines=wrap(text,w-12);lines.forEach((l,i)=>write(l,align==='center'?x+w/2:align==='left'?x+6:x+w-6,y+(h-lines.length*13)/2+7+i*13,align));};
 const labelSize=12,valueSize=12;
 const lineCount=(text,w,size,bold=false)=>{font(size,bold);return wrap(text,w-12).length;};
 const table=(el,x,y,w)=>{if(!el)return y;const rows=[...el.querySelectorAll('tr')],hasHeader=!!el.querySelector('thead');let yy=y;for(let j=0;j<rows.length;j++){const cells=[...rows[j].children];const weights=el.matches('.repayment-list')?[.52,.30,.18]:el.matches('.constructionRules')&&cells.length===4?[.12,.12,.48,.28]:el.matches('.desktop-schedule')&&!report.querySelector('.draw-report-columns')&&cells.length>2?[.28,...Array(cells.length-1).fill(.72/(cells.length-1))]:cells.map(()=>1/cells.length);const widths=weights.map(v=>v*w);font(9);const vals=cells.map(c=>(c.querySelector('.period-name')?.textContent||c.textContent.trim()).replace(/ريال/g,''));const numeric=cells.map((c,i)=>c.tagName==="TD"&&(!!c.querySelector(".amount")||c.classList.contains("payment-cell")||/^[\d,.%\s]+$/.test(vals[i])));const h=Math.max(j===0&&hasHeader?30:25,...vals.map((v,i)=>lineCount(v,widths[i],numeric[i]?valueSize:labelSize,j===0&&hasHeader||rows[j].classList.contains("period-total"))*13+10));let edge=en?x:x+w;cells.forEach((c,i)=>{if(!en)edge-=widths[i];cell(vals[i],edge,yy,widths[i],h,j===0&&hasHeader||rows[j].classList.contains('period-total')?'#eff5f7':'',numeric[i]?valueSize:labelSize,j===0&&hasHeader||rows[j].classList.contains("period-total"),c.classList.contains('payment-cell')||c.classList.contains('duration-cell')||!!c.querySelector('.amount')||/^[\d,.%\s]+$/.test(vals[i])?'center':align);if(en)edge+=widths[i];});yy+=h;}return yy;};
 fresh();font(16,true);write(report.querySelector('.reportHead h2')?.textContent||'العرض المبدئي للعميل / ـة :' ,width/2,34,'center','#008d8c');font(9);write(onePage?'':report.querySelector('.product-title')?.textContent||'',width/2,53,'center','#857b96');
 const metrics=[...report.querySelectorAll('.resultMetrics>div')];const stacked=!!report.querySelector('.periods-block');const x=stacked||en?margin:width/2+12,w=stacked?width-margin*2:width/2-margin-12;let rightY=72;
 const metricHeight=Math.min(23,Math.max(18,455/Math.max(1,metrics.length)));
 for(let i=0;i<metrics.length;i++){
  const label=metrics[i].querySelector('dt').textContent,value=metrics[i].querySelector('dd').textContent;
  const paymentRow=metrics[i].classList.contains('personal-installment-row');
  const rowHeight=Math.max(paymentRow?36:metricHeight,lineCount(label,w*.52,labelSize,paymentRow)*13+10,lineCount(value,w*.48,valueSize,paymentRow)*13+10);
  if(!onePage&&rightY+rowHeight>height-55){save();fresh();rightY=35;}
  cell(label,en?x:x+w*.48,rightY,w*.52,rowHeight,paymentRow?'#eff5f7':'',labelSize,paymentRow);
  cell(value,en?x+w*.52:x,rightY,w*.48,rowHeight,paymentRow?'#eff5f7':i===0?'#e9f4f5':'',valueSize,paymentRow,'center');
  rightY+=rowHeight;
 }
 const manual=!!report.querySelector('.draw-report-columns');
 let leftY=manual?72:table(report.querySelector('.desktop-schedule'),!stacked&&en?width/2+12:margin,stacked?rightY+14:72,w);if(manual){font(12,true);write(t('آلية صرف الدفعات حسب سياسة البنك','Drawdown release schedule under bank policy'),en?width/2+12:margin+w,81);leftY=table(report.querySelector('.constructionRules'),en?width/2+12:margin,96,w);font(12,true);write(t('دفعات العميل','Client drawdowns'),en?x:x+w,rightY+15);rightY=table(report.querySelector('.desktop-schedule'),x,rightY+28,w);}for(const extra of report.querySelectorAll('table'))if(!extra.matches('.desktop-schedule,.constructionTable,.constructionRules,.phase-rates'))leftY=table(extra,margin,leftY+15,w);
 const supportRows=[...report.querySelectorAll('.repayment-summary>div')];
 for(const row of supportRows){const yy=leftY+6;cell(row.querySelector('dt').textContent,margin+w*.4,yy,w*.6,21,'',9);cell(row.querySelector('dd').textContent,margin,yy,w*.4,21,'',valueSize,true,'center');leftY=yy+21;}
 let y=Math.max(rightY,leftY)+16;
 const draw=report.querySelector('.constructionTable,.constructionRules');if(draw&&!manual){
 const rows=[...draw.querySelectorAll('tr')];let tableHeight=0;font(9);for(let j=0;j<rows.length;j++){const cells=[...rows[j].children],cw=(width-margin*2)/cells.length;tableHeight+=Math.max(j===0?30:25,...cells.map(c=>wrap(c.textContent.trim().replace(/ريال/g,''),cw-12).length*13+10));}
 if(!onePage&&y+12+tableHeight>height-55){save();fresh();y=35;}font(12,true);write(t('دفعات البناء الذاتي','Self-build drawdowns'),edgeX,y);y=table(draw,margin,y+12,width-margin*2)+15;}

 const disclaimer=report.querySelector('.reportDisclaimer');if(disclaimer){font(11);for(const paragraph of disclaimer.querySelectorAll('p')){const lines=wrap('* '+paragraph.textContent,width-margin*2);if(!onePage&&y+lines.length*16>height-40){save();fresh();font(11);y=35;}lines.forEach((line,i)=>write(line,edgeX,y+i*16));y+=lines.length*16+5;}y+=8;}
 for(const block of report.querySelectorAll('.reportRequirements,.reportNotes')){
  const body=block.querySelector('p')?.textContent.trim();
  if(!body)continue;
  font(11);
  const lines=wrap(body,width-margin*2-24);
  const pageBottom=(onePage?2200:height)-55;
  const linesPerPage=Math.floor((pageBottom-35-40)/19);
  for(let start=0;start<lines.length;start+=linesPerPage){
   const section=lines.slice(start,start+linesPerPage);
   const h=section.length*19+40;
   if(y+h>pageBottom){
    usedHeight=Math.max(height,y);
    save();fresh();y=35;
   }
   ctx.fillStyle='#eff7f8';ctx.fillRect(margin,y,width-margin*2,h);
   font(13,true);write(block.querySelector('h3').textContent,en?margin+12:width-margin-12,y+17);
   font(11);section.forEach((line,i)=>write(line,en?margin+12:width-margin-12,y+39+i*19));
   y+=h+12;
  }
 }
 const identity=[...report.querySelectorAll('.reportIdentity>div')].map(d=>d.querySelector('dt').textContent+'  '+d.querySelector('dd').textContent).join('     ');const identityY=onePage?y+16:Math.min(height-22,Math.max(y+10,height-30));font(11,true);write(identity,width/2,identityY,'center');usedHeight=Math.max(height,identityY+22);save();return pages;
}
function reportTitle(report){
 const en=report.lang==='en';
 const heading=report.querySelector('.reportHead h2')?.textContent||'';
 const name=heading.replace(/^(?:Client Financing Summary|Preliminary Financing Offer):\s*/u,'').replace(/^(?:حسبة العميل|العرض المبدئي للعميل)\s*(?:\/\s*ـة)?\s*[:：]?\s*/u,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim();
 return (en?'Preliminary Financing Offer':'العرض المبدئي للعميل')+(name?' '+name:'');
}
function pdfText(text){return '<FEFF'+text.split('').map(c=>c.charCodeAt(0).toString(16).padStart(4,'0')).join('')+'>';}
function pdfBlob(pages,title){
 const parts=[], offsets=[0];
 let length=0;
 const append=value=>{const bytes=typeof value==='string'?encoder.encode(value):value;parts.push(bytes);length+=bytes.length;};
 const object=(id,body)=>{offsets[id]=length;append(id+' 0 obj\n');body();append('\nendobj\n');};
 append('%PDF-1.4\n');
 object(1,()=>append('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>'));
 object(2,()=>append('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>'));
 pages.forEach((jpeg,i)=>{
  const page=3+i*3, stream=page+1, img=page+2;
  object(page,()=>append(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${stream} 0 R >>`));
  const commands=`q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q\n`;
  object(stream,()=>append(`<< /Length ${commands.length} >>\nstream\n${commands}endstream`));
  object(img,()=>{append(`<< /Type /XObject /Subtype /Image /Width ${width*scale} /Height ${height*scale} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);append(jpeg);append('\nendstream');});
 });
 const info=3+pages.length*3;
 object(info,()=>append('<< /Title '+pdfText(title)+' >>'));
 const xref=length;
 append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(const offset of offsets.slice(1))append(String(offset).padStart(10,'0')+' 00000 n \n');
 append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
 return new Blob(parts,{type:'application/pdf'});
}

export function invalidateReport(){
 if(prepared)URL.revokeObjectURL(prepared.url);prepared=null;
 const open=document.getElementById('openPdf');open.removeAttribute('href');open.removeAttribute('download');open.hidden=true;document.title='حاسبة التمويل';
 document.getElementById('download').disabled=true;document.getElementById('sharePdf').disabled=true;
}
export function prepareReport(report){
 report=localizedReport(report,document.getElementById('reportEnglish')?.getAttribute('aria-checked')==='true'?'en':'ar');
 if(prepared)URL.revokeObjectURL(prepared.url);
 const title=reportTitle(report),blob=pdfBlob(drawPages(report),title);
 document.title=title;
 prepared={blob,title,url:URL.createObjectURL(blob)};
 const open=document.getElementById('openPdf');open.href=prepared.url;open.download=title+'.pdf';open.title=title;open.hidden=false;
 const file=new File([blob],title+'.pdf',{type:'application/pdf'});
 document.getElementById('download').disabled=false;document.getElementById('sharePdf').disabled=false;
 document.getElementById('sharePdf').hidden=!(navigator.canShare&&navigator.canShare({files:[file]}));
}
export function downloadReport(report){
 if(!prepared)return;
 const link=document.createElement('a');link.href=prepared.url;link.download=prepared.title+'.pdf';link.target='_blank';document.body.append(link);link.click();link.remove();
}
export async function shareReport(report){
 if(!prepared)return;
 try{await navigator.share({title:prepared.title,files:[new File([prepared.blob],prepared.title+'.pdf',{type:'application/pdf'})]});}catch(e){if(e.name!=='AbortError')downloadReport(report);}
}

