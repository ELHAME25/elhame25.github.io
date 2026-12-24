// مرجع المستخدم: IMG_3462.jpeg (الشخصي)، IMG_3473.jpeg (العقاري، مرجع أكتوبر الأحدث).
// تُحدّث جداول التسعير هنا حسب المراجع المعتمدة.
export const pricingReference={
 personal:{
  privateA:[[3000,6.64,7.04,6.04],[5000,6.06,6.46,5.96],[8000,5.50,5.90,5.01],[10000,3.78,4.18,3.75],[20000,3.10,3.50,3.00],[25000,3.00,3.40,2.45],[40000,2.68,3.08,2.22],[70000,2.62,3.02,2.12]],
  privateB:[[3000,6.74,7.14,6.14],[5000,6.16,6.56,6.06],[8000,5.60,6.00,5.11],[10000,3.88,4.28,3.85],[20000,3.20,3.60,3.10],[25000,3.10,3.50,2.55],[40000,2.78,3.18,2.32],[70000,2.72,3.12,2.22]],
  privateC:[[3000,7.04,7.44,6.34],[5000,6.46,6.86,6.26],[8000,5.90,6.30,5.31],[10000,4.18,4.58,4.05],[20000,3.50,3.90,3.30],[25000,3.40,3.80,2.75],[40000,3.08,3.48,2.52],[70000,3.02,3.42,2.42]],
  civil:[[3000,5.59,5.99,4.99],[5000,4.69,5.09,4.59],[8000,4.69,5.09,4.25],[10000,3.52,3.92,3.49],[20000,3.09,3.49,2.99],[25000,2.99,3.39,2.44],[40000,2.65,3.05,2.19],[70000,2.59,2.99,2.09]],
  military:[[3000,5.85,6.25,5.25],[5000,5.26,5.66,5.16],[8000,5.05,5.45,4.61],[10000,3.67,4.07,3.64],[20000,3.26,3.66,2.24],[25000,3.06,3.46,2.51],[40000,2.65,3.05,2.19],[70000,2.59,2.99,2.09]],
  corporation:[[3000,6.12,6.52,5.52],[5000,5.54,5.94,5.44],[8000,5.00,5.40,4.56],[10000,3.70,4.10,3.67],[20000,3.16,3.56,3.06],[25000,3.06,3.46,2.51],[40000,2.79,3.19,2.33],[70000,2.73,3.13,2.23]],
  retired:[[3000,5.59,5.99,4.99],[5000,4.69,5.09,4.59],[8000,4.69,5.09,4.25],[10000,3.52,3.92,3.49],[20000,3.09,3.49,2.99],[25000,2.99,3.39,2.44],[40000,2.65,3.05,2.19],[70000,2.59,2.99,2.09]],
  trainee:[[2000,7.99,null,null],[5000,7.99,null,null],[20000,7.99,null,null]],
  unapproved:[[15000,6.35,6.75,6.30],[20000,6.21,6.61,6.16],[25000,6.15,6.55,6.10],[40000,6.10,6.50,6.05],[70000,6.00,6.40,5.95]],
  nonSaudi:[[5000,6.40,6.80,5.81],[8000,5.15,5.55,4.55],[10000,5.00,5.40,3.80],[20000,4.50,4.90,3.25],[25000,4.40,4.80,4.19],[40000,4.30,4.70,4.10],[70000,4.05,4.45,4.00]],
  nonSalaryBanker:[[8000,6.74,7.14,null],[10000,6.40,6.80,null],[20000,6.26,6.66,null],[40000,5.99,6.39,null]]
 },
 // نسب العقاري المستخدمة في المسارات السابقة.
 mortgage:{months:[60,120,180,240,300,360],supported:[4.05,4.25,4.57,4.90,5.25,5.56],unsupported:[5.30,5.40,5.50,5.80,6.20,6.60],lienUnsupported:[5.90,6.15,6.40,6.65,7.15,7.40]}
};
export const personalClasses={privateA:{minimum:5000,months:60},privateB:{minimum:8000,months:48},privateC:{minimum:10000,months:36},unapproved:{minimum:15000,months:12}};
export function validatePersonalClass(sector,income){const rule=personalClasses[sector];if(rule&&income<rule.minimum)throw Error(sector==='unapproved'?'الحد الأدنى للراتب لجهة غير معتمدة هو 15,000 ريال.':'الحد الأدنى للراتب لفئة '+sector.slice(-1)+' هو '+rule.minimum.toLocaleString('en-US')+' ريال.');}
export function personalRate(sector,income,product='new'){
 validatePersonalClass(sector,income);
 const col={new:1,refinance:2,buyout:3}[product];
 if(col===undefined)throw Error('اختر نوع التمويل الشخصي.');
 const row=pricingReference.personal[sector]?.findLast(r=>income>=r[0]);
 if(!row||row[col]===null)throw Error('لا توجد نسبة مطابقة في المرجع لهذه الحالة.');
 return row[col];
}
// Resident Flat rates supplied by the user in IMG_3670.jpeg; maximum 240 months.
export const residentMortgageRates={months:[60,120,180,240],ready:[5.55,5.99,6.30,6.70],offplan:[5.05,5.49,5.80,6.20]};
export const residentMortgageProperties=['ready','offplan'];
function legacyMortgageRate(months,support,property='ready',resident=false,product){
 if(resident&&['ready','offplan'].includes(property)){
  const minimum=property==='ready'?24:1;
  if(!Number.isInteger(months)||months<minimum||months>240)throw Error('مدة تمويل المقيم '+(property==='ready'?'للشراء الجاهز من 24':'للبيع على الخارطة من 1')+' إلى 240 شهرًا، مع مراعاة الحد الأعلى للعمر.');
  return residentMortgageRates[property][residentMortgageRates.months.findIndex(max=>months<=max)];
 }
 const table=pricingReference.mortgage;
 if(!Number.isInteger(months)||months<1||months>360)throw Error('أدخل مدة عقاري بين 1 و360 شهرًا.');
 const supported=property!=='land'&&(support==='monthly'||support==='package');
 const band=table.months.findIndex(max=>months<=max);
 return table[supported?'supported':property==='lien'?'lienUnsupported':'unsupported'][band];
}
const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
export function financingDeductions(principal,product='personal',balance=0){
 if(!Number.isFinite(principal)||principal<0||!Number.isFinite(balance)||balance<0)throw Error('أدخل مبلغًا صحيحًا للمديونية.');
 const fee=cents(Math.min(principal*(product==='personal'?.005:.01),product==='personal'?2500:5000));
 const vat=cents(fee*.15),charges=cents(fee+vat),afterFees=product==='personal'?cents(principal-charges):principal;
 return {fee,vat,charges,afterFees,feesPaidSeparately:product!=='personal',balance,netCash:cents(afterFees-balance)};
}

// مرجع العقاري: «هوامش الربح عقاري تحديث ديسمبر» المرفق بتاريخ 2026-12-20.
// كل صف: [بداية الأشهر، نهاية الأشهر، Flat%، EIR%]. النسبة المستخدمة بالحسبة هي Flat.
export const decemberMortgageReference = {
 supportedPurchase: [
  [24,60,4.22,7.60],[61,72,4.26,7.57],[73,84,4.30,7.58],
  [85,96,4.35,7.57],[97,108,4.39,7.58],[109,120,4.44,7.59],
  [121,132,4.50,7.58],[133,144,4.56,7.61],[145,156,4.62,7.62],
  [157,168,4.69,7.63],[169,180,4.75,7.71],[181,192,4.82,7.72],
  [193,204,4.90,7.72],[205,216,4.96,7.80],[217,228,5.04,7.81],
  [229,240,5.11,7.82],[241,252,5.18,7.89],[253,264,5.25,7.96],
  [265,276,5.33,7.97],[277,288,5.39,7.98],[289,300,5.46,8.05],
  [301,312,5.53,8.06],[313,324,5.59,8.06],[325,336,5.66,8.07],
  [337,348,5.72,8.08],[349,360,5.79,8.09]
 ],
 supportedConstruction: [
  [24,60,4.72,8.67],[61,72,4.76,8.66],[73,84,4.80,8.64],
  [85,96,4.85,8.63],[97,108,4.89,8.60],[109,120,4.94,8.60],
  [121,132,5.00,8.60],[133,144,5.06,8.61],[145,156,5.12,8.61],
  [157,168,5.19,8.64],[169,180,5.25,8.64],[181,192,5.32,8.66],
  [193,204,5.40,8.70],[205,216,5.46,8.70],[217,228,5.54,8.74],
  [229,240,5.61,8.76],[241,252,5.68,8.78],[253,264,5.75,8.80],
  [265,276,5.83,8.83],[277,288,5.89,8.84],[289,300,5.96,8.87],
  [301,312,6.03,8.89],[313,324,6.09,8.90],[325,336,6.16,8.92],
  [337,348,6.22,8.94],[349,360,6.29,8.96]
 ],
 unsupportedTransfer: [
  [1,60,4.25,7.86],[61,120,4.65,8.14],[121,180,4.95,8.21],
  [181,240,5.35,8.42],[241,300,5.65,8.48],[301,360,6.15,8.80]
 ],
 unsupportedNoTransfer: [
  [1,60,4.70,8.64],[61,120,5.15,8.92],[121,180,5.45,8.92],
  [181,240,5.85,9.07],[241,300,6.15,9.10],[301,360,6.65,9.38]
 ],
 unsupportedRefinanceNoTransfer: [
  [1,60,5.20,9.50],[61,120,5.65,9.69],[121,180,5.95,9.62],
  [181,240,6.35,9.71],[241,300,6.65,9.70],[301,360,7.15,9.95]
 ],
 residentPurchase: [
  [1,60,5.25,9.58],[61,120,5.65,9.69],[121,180,5.95,9.62],
  [181,240,6.35,9.71],[241,300,6.65,9.70],[301,360,7.15,9.95]
 ],
 residentOffplan: [
  [1,60,5.75,10.43],[61,120,6.15,10.44],[121,180,6.45,10.30],
  [181,240,6.85,10.34],[241,300,7.15,10.29],[301,360,7.65,10.51]
 ]
};
// تصنيف شراء المديونية مستقل عن إعادة التمويل.
// الملف يذكر 24 شهرًا للشراء من طرف ثالث بتحويل الراتب، و1 لبقية غير المدعوم.
export function fixedMortgagePricing(months,support,property='ready',resident=false,{salaryTransfer=true,transaction='purchase'}={}){
 if(!['ready','land','self','offplan','lien'].includes(property))throw Error('نوع العقار غير معروف في مرجع التسعير.');
 if(!['purchase','buyout','refinance'].includes(transaction))throw Error('نوع عملية التمويل غير معروف في مرجع التسعير.');
 const supported=property!=='land'&&['monthly','package'].includes(support);
 const purchase=['ready','land'].includes(property)&&transaction==='purchase';
 let key,minimum=1;
 if(resident){
  if(!salaryTransfer)throw Error('نسبة المقيم بدون تحويل الراتب غير واردة في المرجع.');
  if(!residentMortgageProperties.includes(property)||transaction==='refinance')throw Error('لا توجد نسبة مطابقة للمقيم في المرجع لهذه الحالة.');
  key=property==='offplan'?'residentOffplan':'residentPurchase';
  minimum=purchase?24:1;
 }else if(supported){
  if(transaction==='refinance')throw Error('نسبة إعادة التمويل المدعوم غير واردة في المرجع.');
  key=['self','offplan'].includes(property)?'supportedConstruction':'supportedPurchase';
  minimum=24;
 }else{
  key=transaction==='buyout'?'unsupportedTransfer':
   transaction==='refinance'?(salaryTransfer?'unsupportedNoTransfer':'unsupportedRefinanceNoTransfer'):
   salaryTransfer?'unsupportedTransfer':'unsupportedNoTransfer';
  minimum=purchase&&salaryTransfer?24:1;
 }
 if(!Number.isInteger(months)||months<minimum||months>360)throw Error('تبدأ شرائح التسعير لهذه الحالة من '+minimum+' إلى 360 شهرًا.');
 const row=decemberMortgageReference[key].find(([from,to])=>months>=from&&months<=to);
 if(!row)throw Error('لا توجد نسبة مطابقة لمدة التمويل في المرجع.');
 return {flat:row[2],eir:row[3],minimumMonths:Math.max(minimum,row[0]),maximumMonths:row[1],reference:key};
}
export function mortgageRate(months,support,property='ready',resident=false,product,options){
 // الثابت والمرن يعتمدان جدول النسب نفسه بحسب المدة ونوع الدعم.
 if(!['fixed','flex'].includes(product))return legacyMortgageRate(months,support,property,resident,product);
 if(resident){
  if(!residentMortgageProperties.includes(property))throw Error('تمويل المقيم متاح للشراء الجاهز والبيع على الخارطة.');
  if(months>240)throw Error('المدة القصوى للمقيم 240 شهرًا، مع مراعاة الحد الأعلى للعمر.');
 }
 return fixedMortgagePricing(months,support,property,resident,options).flat;
}
