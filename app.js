'use strict';
const d=window.PHARMACY_DATA,$=id=>document.getElementById(id);
let lang='en',page=1;
$('size').value=window.matchMedia('(max-width:760px)').matches?'10':'20';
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
 $('search').placeholder=tr('Search medicine or brand','दवा या ब्रांड खोजें');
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
 $('body').replaceChildren(...filtered.slice((page-1)*size,page*size).map(r=>{const row=el('tr');cols.forEach(c=>{const td=el('td',present(r[c.key])?String(r[c.key]):'—');td.dataset.label=lang==='hi'?(hiCols[c.key]||c.label):c.label;if(c.key==='quantity'){td.textContent='';const val=r[c.key];const known=present(val);const badge=el('span',known?(val>0?tr('In stock','स्टॉक में'):tr('Out of stock','स्टॉक में नहीं')):tr('Not reported','जानकारी नहीं'));badge.className='qty-status '+(known?(val>0?'available':'unavailable'):'unknown');const num=el('span',known?String(val):'—');num.className='qty-number';td.append(num,badge)}row.append(td)});return row}));
 $('page').textContent=tr('Page','पृष्ठ')+' '+page+' / '+pages;$('prev').disabled=page<=1;$('next').disabled=page>=pages;
 $('price-note').textContent=d.pharmacyType==='hospital'?tr('Hospital pharmacy: manufacturer, brand, generic name, PTR and PTC are required.','अस्पताल फार्मेसी: निर्माता, ब्रांड, जेनेरिक, PTR और PTC आवश्यक हैं।'):d.pharmacyType==='retail'?'':tr('Pharmacy type is pending confirmation; hospital price disclosure applies where required.','फार्मेसी के प्रकार की पुष्टि बाकी है।');
 if(d.lastUpdated && Date.now()-Date.parse(d.lastUpdated+'T00:00:00+05:30')>8*86400000)$('price-note').textContent+=' '+tr('Stock is more than 7 days old; confirm availability directly.','स्टॉक 7 दिन से पुराना है; उपलब्धता की पुष्टि करें।');
 fields('licence-fields', [['Pharmacy name','फार्मेसी नाम',d.name],['Licence holder','लाइसेंस धारक',d.licenceHolder],['Drug licence no. 1','दवा लाइसेंस संख्या 1',d.licence1],['Drug licence no. 2','दवा लाइसेंस संख्या 2',d.licence2],['GSTIN','जीएसटीआईएन',d.gstin],['Registered address','पंजीकृत पता',d.address]]);
 fields('pharmacist-fields',[['Full name','पूरा नाम',d.pharmacist.name],['Registration number','पंजीकरण संख्या',d.pharmacist.registration]]);
 if(d.pharmacist.photo){const img=el('img');img.src=d.pharmacist.photo;img.alt=d.pharmacist.name||'Pharmacist';$('photo').replaceChildren(img)}
 $('hours').textContent=d.hours==='24 × 7 (Open 24 hours)'?tr('24 × 7','24 × 7'):(d.hours||pending());
 const actions=$('contact-actions');actions.replaceChildren();
 const contacts=[
 [d.phone&&'tel:'+d.phone.replace(/\s/g,''),tr('Call','कॉल')+' · '+d.phone,'primary-action','M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.6 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5l2.8.6a2 2 0 0 1 1.8 2.1Z'],
 [d.whatsapp&&'https://wa.me/'+d.whatsapp.replace(/\D/g,''),tr('WhatsApp','व्हाट्सऐप'),'whatsapp','M20.5 11.5a8.5 8.5 0 0 1-12.2 7.7L4 20l.8-4.3A8.5 8.5 0 1 1 20.5 11.5Z'],
 [d.maps,tr('Directions','दिशा-निर्देश'),'directions','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15'],
 [d.email&&'mailto:'+d.email,d.email,'email-action','M3 5h18v14H3z M3 6l9 7 9-7']
 ];
 contacts.forEach(([url,label,cls,path])=>{if(!url)return;const a=el('a');a.href=url;a.className=cls;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',path);svg.append(p);a.append(svg,el('span',label));actions.append(a)});

}
['search','availability','sort','size'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',()=>{page=1;render()}));
function movePage(delta){page+=delta;render();$('stock').scrollIntoView({block:'start'});}
$('prev').onclick=()=>movePage(-1);$('next').onclick=()=>movePage(1);
$('language').onclick=()=>{lang=lang==='en'?'hi':'en';render()};$('menu').onclick=()=>{const open=$('nav').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open))};$('nav').addEventListener('click',()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false')});render();
