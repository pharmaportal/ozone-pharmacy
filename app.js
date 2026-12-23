'use strict';
const d=window.PHARMACY_DATA,$=id=>document.getElementById(id);
let lang='en',page=1;
const tr=(en,hi)=>lang==='hi'?hi:en;
const pending=()=>tr('Pending information','जानकारी बाकी है');
const present=v=>v!==null&&v!==undefined&&v!=='';
const records=Array.isArray(d.stock)?d.stock:[];
const cols=(d.stockColumns||[]).filter(c=>records.some(r=>present(r[c.key])));
const hiCols={name:'दवा / ब्रांड',generic:'जेनेरिक नाम',manufacturer:'निर्माता',strength:'स्ट्रेंथ',form:'प्रकार',quantity:'मात्रा',unit:'इकाई',ptr:'PTR (₹)',ptc:'PTC (₹)'};
function el(tag,txt){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function fields(id,entries){const node=$(id);node.replaceChildren();entries.forEach(([en,hi,v])=>{const row=el('div');row.append(el('dt',tr(en,hi)),el('dd',present(v)?v:pending()));node.append(row)})}
function setOptions(id,labels){Array.from($(id).options).forEach((o,i)=>o.textContent=labels[i])}
function render(){
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-en]').forEach(n=>n.textContent=n.dataset[lang]);
 $('search').placeholder=tr('Search medicine, generic or manufacturer','दवा, जेनेरिक या निर्माता खोजें');
 setOptions('availability',[tr('All availability','सभी उपलब्धता'),tr('In stock','स्टॉक में'),tr('Out of stock','स्टॉक में नहीं')]);
 setOptions('sort',[tr('Excel order','Excel क्रम'),tr('Name A–Z','नाम A–Z'),tr('Name Z–A','नाम Z–A')]);
 $('availability').hidden=!cols.some(c=>c.key==='quantity');
 $('date').textContent=d.lastUpdated?new Date(d.lastUpdated+'T00:00:00+05:30').toLocaleDateString(lang==='hi'?'hi-IN':'en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}):tr('Pending','बाकी है');
 const q=$('search').value.trim().toLowerCase(),av=$('availability').value,sort=$('sort').value;
 let filtered=records.filter(r=>Object.values(r).some(v=>String(v).toLowerCase().includes(q))&& (av==='all'||(!present(r.quantity)?false:av==='in'?r.quantity>0:r.quantity===0)));
 if(sort!=='original')filtered.sort((a,b)=>String(a.name).localeCompare(String(b.name))*(sort==='az'?1:-1));
 const size=Number($('size').value),pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.min(page,pages);
 $('count').textContent=filtered.length+' '+tr('records','रिकॉर्ड');
 $('empty').hidden=filtered.length>0;$('tablebox').hidden=!filtered.length;$('pagination').hidden=!filtered.length;
 $('empty-title').textContent=records.length?tr('No matching medicines','कोई मिलती दवा नहीं'):tr('Stock publication pending','स्टॉक प्रकाशन बाकी है');
 $('empty-text').textContent=records.length?tr('Try a different search or filter.','अन्य खोज या फ़िल्टर का प्रयोग करें।'):tr("The pharmacy's verified medicine inventory has not been uploaded yet.",'फार्मेसी का सत्यापित स्टॉक अभी अपलोड नहीं हुआ है।');
 const h=el('tr');cols.forEach(c=>{const x=el('th',lang==='hi'?(hiCols[c.key]||c.label):c.label);x.scope='col';h.append(x)});$('head').replaceChildren(h);
 $('body').replaceChildren(...filtered.slice((page-1)*size,page*size).map(r=>{const row=el('tr');cols.forEach(c=>row.append(el('td',present(r[c.key])?String(r[c.key]):'—')));return row}));
 $('page').textContent=tr('Page','पृष्ठ')+' '+page+' / '+pages;$('prev').disabled=page<=1;$('next').disabled=page>=pages;
 $('price-note').textContent=d.pharmacyType==='hospital'?tr('Hospital pharmacy: manufacturer, brand, generic name, PTR and PTC are required.','अस्पताल फार्मेसी: निर्माता, ब्रांड, जेनेरिक, PTR और PTC आवश्यक हैं।'):d.pharmacyType==='retail'?'':tr('Pharmacy type is pending confirmation; hospital price disclosure applies where required.','फार्मेसी के प्रकार की पुष्टि बाकी है।');
 if(d.lastUpdated && Date.now()-Date.parse(d.lastUpdated+'T00:00:00+05:30')>8*86400000)$('price-note').textContent+=' '+tr('Stock is more than 7 days old; confirm availability directly.','स्टॉक 7 दिन से पुराना है; उपलब्धता की पुष्टि करें।');
 fields('licence-fields', [['Pharmacy name','फार्मेसी नाम',d.name],['Drug licence (Form 20)','दवा लाइसेंस (फॉर्म 20)',d.licence1],['Drug licence (Form 21)','दवा लाइसेंस (फॉर्म 21)',d.licence2],['Licence holder / proprietor','लाइसेंस धारक / स्वामी',d.licenceHolder],['Pharmacy type','फार्मेसी प्रकार',d.pharmacyType==='retail'?tr('Retail pharmacy','खुदरा फार्मेसी'):d.pharmacyType==='hospital'?tr('Hospital pharmacy','अस्पताल फार्मेसी'):null],['GSTIN','जीएसटीआईएन',d.gstin],['Registered address','पंजीकृत पता',d.address]]);
 fields('pharmacist-fields',[['Name','नाम',d.pharmacist.name],['Registration number','पंजीकरण संख्या',d.pharmacist.registration],['Qualification','योग्यता',d.pharmacist.qualification],['Photo','फोटो',d.pharmacist.photo?tr('Available','उपलब्ध'):null]]);
 if(d.pharmacist.photo){const img=el('img');img.src=d.pharmacist.photo;img.alt=d.pharmacist.name||'Pharmacist';$('photo').replaceChildren(img)}
 fields('contact-fields',[['Phone','फोन',d.phone],['WhatsApp','व्हाट्सऐप',d.whatsapp],['Email','ईमेल',d.email],['Opening hours','खुलने का समय',d.hours],['Address','पता',d.address]]);
 const actions=$('contact-actions');actions.replaceChildren();[[d.phone&&'tel:'+d.phone.replace(/\s/g,''),tr('Call now','कॉल करें')],[d.whatsapp&&'https://wa.me/'+d.whatsapp.replace(/\D/g,''),tr('WhatsApp','व्हाट्सऐप')],[d.email&&'mailto:'+d.email,tr('Email','ईमेल')],[d.maps,tr('Directions','दिशा-निर्देश')]].forEach(([url,label])=>{if(url){const a=el('a',label);a.href=url;actions.append(a)}});
}
['search','availability','sort','size'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',()=>{page=1;render()}));
$('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};
$('language').onclick=()=>{lang=lang==='en'?'hi':'en';render()};$('menu').onclick=()=>{const open=$('nav').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open))};$('nav').addEventListener('click',()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false')});render();
