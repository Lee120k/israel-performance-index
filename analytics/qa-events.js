const { chromium } = require('playwright');
const B='http://127.0.0.1:8765/';
const res=[]; const ok=(name,cond,info='')=>res.push([cond?'PASS':'FAIL',name,info]);
(async()=>{
 const br=await chromium.launch();
 async function page(opts={}){
   const ctx=await br.newContext({viewport:opts.vp||{width:1280,height:800},...(opts.mobile?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile'}:{})});
   const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
   await p.route(/googletagmanager|clarity\.ms|fonts|wikipedia|wikimedia/,r=>r.abort());
   if(opts.init) await p.addInitScript(opts.init);
   if(opts.consented!==false && !opts.fresh) await p.addInitScript(()=>{localStorage.setItem('ipi_consent_v1',JSON.stringify({v:1,analytics:true,marketing:false,at:'t'}));sessionStorage.setItem('ipi_entered','1')});
   return {p,ctx,errs};
 }
 const ev=p=>p.evaluate(()=>dataLayer.filter(e=>e.event&&!/^gtm\./.test(e.event)).map(e=>({...e})));
 const names=a=>a.map(e=>e.event);
 const consentCalls=p=>p.evaluate(()=>dataLayer.filter(e=>e[0]==='consent').map(e=>[e[1],JSON.stringify(e[2])]));

 // 1. consent defaults + banner
 let {p,ctx,errs}=await page({fresh:true});
 await p.goto(B+'articles.html'); await p.waitForTimeout(300);
 let cc=await consentCalls(p);
 ok('consent default denied first', cc[0][0]==='default' && /"analytics_storage":"denied"/.test(cc[0][1]) && /"ad_user_data":"denied"/.test(cc[0][1]), cc[0][1]);
 ok('welcome gate shown on first visit', await p.isVisible('#ipi-welcome'));
 ok('welcome explains mission + consent choices', (await p.textContent('#ipi-welcome')).includes('רעש צהוב') && (await p.textContent('#ipi-welcome')).includes('להחליט')||(await p.textContent('#ipi-welcome')).includes('משאיר לכם') && (await p.textContent('#ipi-welcome')).includes('כניסה בלי עוגיות מדידה') && (await p.textContent('#ipi-welcome')).includes('התאמה אישית'));
 ok('no tracking events before entering', (await ev(p)).filter(x=>!/^ipi_/.test(x.event)).length===0);
 await p.click('[data-w=reject]');
 let se=(await ev(p)).find(x=>x.event==='site_enter'); ok('site_enter on click (real visitor)', se && se.is_first_visit==='yes' && se.time_to_enter>=0, JSON.stringify(se));
 ok('welcome closed, page scrollable', !(await p.isVisible('#ipi-welcome')) && await p.evaluate(()=>document.documentElement.style.overflow!=='hidden'));
 cc=await consentCalls(p); ok('reject -> update denied', cc.at(-1)[0]==='update' && /"analytics_storage":"denied"/.test(cc.at(-1)[1]));
 ok('banner closes after choice', !(await p.isVisible('#ipi-consent')));
 await p.reload(); await p.waitForTimeout(200);
 ok('same visit: no welcome, no banner on reload', !(await p.isVisible('#ipi-consent')) && !(await p.isVisible('#ipi-welcome')));
 { const p2=await ctx.newPage(); await p2.route(/googletagmanager|clarity\.ms/,r=>r.abort()); await p2.goto(B+'index.html'); await p2.waitForTimeout(300);
   ok('new visit (new tab/session): welcome again, enter-only', await p2.isVisible('#ipi-welcome [data-w=enter]') && !(await p2.isVisible('#ipi-welcome [data-w=reject]')));
   await p2.click('[data-w=enter]'); const s2=(await ev(p2)).find(x=>x.event==='site_enter'); ok('returning site_enter', s2 && s2.is_first_visit==='no'); await p2.close(); }
 await p.click('.ipi-privacy-link'); ok('privacy link reopens settings (withdraw/change)', await p.isVisible('#ipi-consent fieldset'));
 await p.check('[name=analytics]'); await p.click('[data-c=save]');
 cc=await consentCalls(p); ok('customise: analytics granted, marketing denied', /"analytics_storage":"granted"/.test(cc.at(-1)[1]) && /"ad_storage":"denied"/.test(cc.at(-1)[1]), cc.at(-1)[1]);
 await p.click('.ipi-privacy-link'); await p.click('[data-c=none]');
 cc=await consentCalls(p); ok('withdraw -> analytics denied again', /"analytics_storage":"denied"/.test(cc.at(-1)[1]));
 // 2. listing: search + category
 await p.fill('[data-ipi-search]','שרים'); await p.waitForTimeout(1500);
 let e=await ev(p); let s=e.find(x=>x.event==='internal_search');
 ok('internal_search', !!s, JSON.stringify(s));
 await p.fill('[data-ipi-search]','write me lee@test.com 0521234567'); await p.waitForTimeout(1500);
 e=await ev(p); s=e.filter(x=>x.event==='internal_search').at(-1);
 ok('search PII scrubbed', s && !/@test|0521234567/.test(s.search_term), s&&s.search_term);
 await p.fill('[data-ipi-search]','');
 await p.selectOption('[data-ipi-category-filter]',{index:1});
 e=await ev(p); s=e.find(x=>x.event==='category_view'); ok('category_view', !!s && !!s.article_category, JSON.stringify(s));
 ok('common params present', s && s.traffic_source && s.landing_page && s.device_type, JSON.stringify({ts:s&&s.traffic_source,lp:s&&s.landing_page,dt:s&&s.device_type}));
 // 3. article (SPA hash) read flow
 await p.selectOption('[data-ipi-category-filter]',{index:0});
 await p.click('#cards a.card'); await p.waitForLoadState('load'); await p.waitForTimeout(300);
 ok('card goes to static article page', /article-reading-the-index\.html$/.test(p.url()), p.url());
 e=await ev(p); let v=e.find(x=>x.event==='article_view');
 ok('article_view with params', v && v.article_id==='reading-the-index' && v.article_title && v.article_category && v.reading_time>=1 && v.content_type==='article', JSON.stringify(v));
 ok('no invented publication_date/author_id', v && !('publication_date' in v) && !('author_id' in v));
 for(let i=0;i<8;i++){await p.mouse.move(100+i,200); await p.waitForTimeout(1000);}
 await p.evaluate(()=>scrollTo(0,document.body.scrollHeight)); await p.waitForTimeout(300);
 e=await ev(p); const n=names(e);
 for(const x of ['article_start','article_read_25','article_read_50','article_read_75','article_read_100']) ok(x, n.includes(x));
 const r100=e.find(x=>x.event==='article_read_100'); ok('active_reading_time + scroll_depth', r100 && r100.active_reading_time>=5 && r100.scroll_depth===100, JSON.stringify({a:r100&&r100.active_reading_time,s:r100&&r100.scroll_depth}));
 ok('read thresholds fire once', n.filter(x=>x==='article_read_50').length===1);
 // complete: needs active >= 40% of reading time
 const rt=v.reading_time*60*0.4; for(let i=0;i<rt+1;i++){await p.mouse.move(200,200+(i%5)); await p.waitForTimeout(1000);}
 e=await ev(p); ok('article_complete', names(e).includes('article_complete'), 'needed '+rt+'s active');
 await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
 e=await ev(p); ok('article_print', names(e).includes('article_print'));
 await p.evaluate(()=>{navigator.share=undefined}); await p.click('[data-ipi-share]');
 e=await ev(p); ok('article_share', names(e).includes('article_share'));
 // source click (external link inside article)
 await p.evaluate(()=>{const a=document.createElement('a');a.href='https://www.cbs.gov.il/x?email=a@b.com&utm_source=t';a.textContent='src';a.id='src';document.querySelector('article:not([hidden]) footer').append(a);a.addEventListener('click',e=>e.preventDefault())});
 await p.click('#src'); e=await ev(p); s=e.find(x=>x.event==='source_click');
 ok('source_click (query PII stripped)', s && s.link_domain==='www.cbs.gov.il' && !/a@b/.test(s.link_url), JSON.stringify(s&&s.link_url));
 await p.evaluate(()=>{const a=document.createElement('a');a.href='#other-article';a.id='rel';a.textContent='rel';document.querySelector('article:not([hidden]) p').append(a);a.addEventListener('click',e=>e.preventDefault())});
 await p.click('#rel'); e=await ev(p); ok('related_article_click', names(e).includes('related_article_click'));
 await p.click('nav a[href="./index.html"]'); await p.waitForLoadState('load');
 ok('JS errors on articles flow', errs.length===0, errs.join('|'));
 // 4. dashboard
 e=await ev(p);  // new page
 await p.waitForTimeout(800);
 ok('index: analytics loaded, no duplicate', await p.evaluate(()=>!!window.IPIAnalytics && document.querySelectorAll('script[src$="ipi-analytics.js"]').length===1));
 const btn=await p.$('main [data-ipi-dashboard-root] button, main button'); if(btn) await btn.click().catch(()=>{});
 await p.selectOption('#from',{index:2}).catch(()=>{});
 e=await ev(p); ok('dashboard_click', names(e).includes('dashboard_click'), JSON.stringify(e.filter(x=>x.event==='dashboard_click').map(x=>x.click_area+':'+x.link_text)));
 ok('JS errors on index', errs.length===0, errs.join('|'));
 await ctx.close();

 // 5. forms + breaking + author (contract test on a fixture)
 ({p,ctx,errs}=await page());
 await p.goto(B+'methodology.html');
 await p.evaluate(()=>{document.body.insertAdjacentHTML('beforeend',`
  <div data-ipi-breaking="b1">מבזק בדיקה</div><a data-ipi-breaking="b1" id="bl" href="#b">לחדשה</a>
  <div data-ipi-author-page="author-x"></div>
  <button data-ipi-form-open="investor" id="io">משקיעים</button>
  <form data-ipi-form="investor" id="fi" onsubmit="event.preventDefault()"><input name="email" id="em"><button>שליחה</button></form>
  <form data-ipi-form="contact" id="fc" onsubmit="event.preventDefault()"><input name="name"></form>
  <form data-ipi-form="journalist" id="fj" onsubmit="event.preventDefault()"><textarea id="ta"></textarea></form>`)});
 await p.evaluate(()=>{ /* re-run listing binders for injected nodes */ });
 await p.click('#io'); await p.fill('#em','secret@x.com'); await p.click('#fi button');
 await p.evaluate(()=>IPIAnalytics.deliver(document.getElementById('fi'),Promise.resolve(new Response(JSON.stringify({ok:true}),{status:200}))));
 await p.evaluate(()=>IPIAnalytics.deliver(document.getElementById('fi'),Promise.resolve(new Response('x',{status:502}))));
 await p.evaluate(()=>IPIAnalytics.deliver(document.getElementById('fi'),Promise.reject(new Error('net'))).catch(()=>{}));
 await p.evaluate(()=>IPIAnalytics.deliver('contact',Promise.resolve(new Response('{}',{status:200}))));
 await p.focus('#ta');
 await p.evaluate(()=>IPIAnalytics.deliver('journalist',Promise.resolve(new Response('{}',{status:200}))));
 await p.evaluate(()=>IPIAnalytics.deliver('journalist',Promise.resolve(new Response('{"ok":false}',{status:200}))));
 await p.click('#bl');
 await p.waitForTimeout(300);
 e=await ev(p); const fn=names(e);
 for(const x of ['investor_form_open','investor_form_start','investor_form_submit','investor_form_success','investor_form_error','contact_form_success','journalist_submission_start','journalist_submission_success','journalist_submission_error','breaking_news_click'])
   ok(x, fn.includes(x));
 ok('investor_form_error x2 (http + network)', fn.filter(x=>x==='investor_form_error').length===2);
 ok('no form values in dataLayer', !JSON.stringify(await p.evaluate(()=>dataLayer)).includes('secret@x.com'));
 ok('forms masked for Clarity', await p.evaluate(()=>[...document.querySelectorAll('form,input,textarea')].every(n=>n.getAttribute('data-clarity-mask')==='true')));
 ok('source_click on methodology external link exists', await p.evaluate(()=>!!document.querySelector('a[href^="http"]')));
 await ctx.close();
 // breaking view + author on load (fixture page)
 ({p,ctx,errs}=await page());
 await p.route(B+'fixture.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="he" dir="rtl"><head><script src="./ipi-analytics.js"></script></head><body><div data-ipi-author-page="author-x">כותב</div><div data-ipi-breaking="b9" style="height:100px">מבזק</div><form data-ipi-form="journalist"><textarea></textarea></form></body></html>'}));
 await p.goto(B+'fixture.html'); await p.waitForTimeout(500);
 e=await ev(p);
 ok('breaking_news_view', names(e).includes('breaking_news_view'));
 ok('author_view', names(e).includes('author_view'));
 ok('journalist page: recording_allowed=false', e.find(x=>x.event==='ipi_page_context').recording_allowed===false);
 await ctx.close();
 // 6. GTM loader: prod host loads once; preview host without dev env loads nothing
 ({p,ctx,errs}=await page({init:()=>{window.IPI_ANALYTICS_CONFIG={productionHosts:['127.0.0.1'],gtmId:'GTM-TEST123'}}}));
 const gtmReq=[]; p.on('request',r=>{if(/googletagmanager/.test(r.url()))gtmReq.push(r.url())});
 await p.goto(B+'index.html'); await p.waitForTimeout(400);
 ok('production: GTM requested exactly once', gtmReq.length===1, gtmReq.join());
 await ctx.close();
 ({p,ctx,errs}=await page({init:()=>{window.IPI_ANALYTICS_CONFIG={productionHosts:['example.org'],gtmId:'GTM-TEST123'}}}));
 const g2=[]; p.on('request',r=>{if(/googletagmanager/.test(r.url()))g2.push(r.url())});
 await p.goto(B+'index.html'); await p.waitForTimeout(400);
 ok('non-production w/o dev env: no GTM', g2.length===0);
 await ctx.close();
 ({p,ctx,errs}=await page({init:()=>{window.IPI_ANALYTICS_CONFIG={productionHosts:['example.org'],gtmId:'GTM-TEST123',gtmDevAuth:'abc',gtmDevPreview:'env-5'}}}));
 const g3=[]; p.on('request',r=>{if(/googletagmanager/.test(r.url()))g3.push(r.url())});
 await p.goto(B+'index.html'); await p.waitForTimeout(400);
 ok('non-production with dev env: GTM dev environment', g3.length===1 && /gtm_auth=abc&gtm_preview=env-5/.test(g3[0]));
 await ctx.close();
 // 7. mobile
 ({p,ctx,errs}=await page({vp:{width:390,height:700},mobile:true}));
 await p.goto(B+'article-reading-the-index.html'); await p.waitForTimeout(300);
 e=await ev(p); ok('mobile device_type', e.find(x=>x.event==='article_view').device_type==='mobile');
 ok('mobile: no horizontal overflow with banner', await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.screenshot({path:'/tmp/qa/mobile-article.png'});
 { const c2=await br.newContext({viewport:{width:390,height:780},deviceScaleFactor:2}); const p3=await c2.newPage(); await p3.route(/googletagmanager|clarity\.ms/,r=>r.abort()); await p3.goto(B+'index.html'); await p3.waitForTimeout(400); await p3.screenshot({path:'/tmp/qa/welcome-mobile.png'}); const c3=await br.newContext({viewport:{width:1280,height:800},deviceScaleFactor:2}); const p4=await c3.newPage(); await p4.route(/googletagmanager|clarity\.ms/,r=>r.abort()); await p4.goto(B+'index.html'); await p4.waitForTimeout(400); await p4.screenshot({path:'/tmp/qa/welcome-desktop.png'}); await c2.close(); await c3.close(); }
 ok('JS errors mobile', errs.length===0, errs.join('|'));
 await ctx.close();
 await br.close();
 for(const r of res) console.log(r.join(' | '));
 console.log('TOTAL', res.length, 'FAIL', res.filter(r=>r[0]==='FAIL').length);
})().catch(e=>{console.error(e);process.exit(1)});
