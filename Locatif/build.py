from pathlib import Path
import base64, json, hashlib, zipfile
base=Path(__file__).resolve().parent
dist=base/'locatif'/'dist'
dist.mkdir(exist_ok=True,parents=True)
out=(base.parent.parent if base.name=='v3' else base.parent)/'outputs'
out.mkdir(exist_ok=True)
def read(f):return (base/f).read_text('utf-8')
def write(f,s):f.write_text(s,encoding='utf-8')
html=read('shell.html').replace('<script>/*THREE.MIN*/','<!-- '+read('THREE-LICENSE.txt')+' -->\n<script>/*THREE.MIN*/').replace('/*THEME*/',read('theme.css')+'\n'+read('decision.css')+'\n'+read('policy.css')+'\n'+read('fiscal.css')+'\n'+read('timeline.css')+'\n'+read('house.css')+'\n'+read('regimes.css')+'\n'+read('local.css')+'\n'+read('horizon.css')+'\n'+read('patrimoine.css')+'\n'+read('sci-ui.css')+'\n'+read('v3compare.css')+'\n'+read('v3.css')+'\n'+read('accueil.css')+'\n'+read('listing.css')+'\n'+read('fiche.css')+'\n'+read('estimates.css')+'\n'+read('charges.css')+'\n'+read('projects.css')+'\n'+read('risk.css')+'\n'+read('pessimiste.css'))
def image_data(f):
    return 'url("data:image/png;base64,'+base64.b64encode((base/f).read_bytes()).decode('ascii')+'")'
art='.residence{background-image:'+image_data("residence.png")+'}.sketch{background-image:'+image_data("objets.png")+'}'
html=html.replace('</style>',art+'</style>')
for k in ['engine','listing','estimates','resale','regimes','sci','investment','deal','export','aide','flux','accueil','project-compare','charges','circuits','three.min','maquettes','ville','charge-scene','app']:
    source=read(k+'.js').replace('/*V3*/',read('v3.js')+'\n'+read('learn.js')+'\n'+read('v3compare.js')+'\n'+read('accueil-ui.js')+'\n'+read('risk-ui.js')).replace('/*LISTINGUI*/',read('listing-ui.js')+'\n'+read('fiche-ui.js')+'\n'+read('estimates-ui.js')+'\n'+read('charges-ui.js')).replace('/*SCIUI*/',read('sci-ui.js')).replace('/*PATRIMOINE*/',read('patrimoine.js')).replace('/*ADVANCED*/',read('advanced.js')).replace('/*HORIZON*/',read('horizon.js')).replace('/*LOCAL*/',read('local.js')).replace('/*STUDY*/',read('study.js')).replace('/*HOUSE*/',read('house.js')).replace('/*TIMELINE*/',read('timeline.js')).replace('/*FISCAL*/',read('fiscal.js')).replace('/*DECISION*/',read('decision.js')).replace('/*POLICY*/',read('policy.js'))
    if k=='app':
        source=source.replace('/*CATALOGUE_UPDATE*/',read('catalogue-update.js')).replace('/*PROJECTS_UI*/',read('pessimiste-ui.js')+'\n'+read('projects-ui.js'))
        old_refs=json.loads(read('catalogue-v1-ref.json'))
        source=source.replace('/*CATALOGUE_REF*/{}',json.dumps(old_refs,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
        samples=json.loads(read('catalogue-38230.json'))['projects']
        source=source.replace('/*CATALOGUE*/[]',json.dumps(samples,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
    assert '</script' not in source.lower()
    html=html.replace('/*'+k.upper()+'*/',source)
standalone=html.replace('<!--PWA-->','')
write(out/'Locatif-V4.0.html',standalone)
write(out/'Locatif-8-projets.json',read('catalogue-38230.json'))
# L'entrée ouverte par double-clic et par les tests doit suivre les sources.
write(base/'Locatif-V4.0.html',standalone)
write(dist/'index.html',html.replace('<!--PWA-->','<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png">'))
manifest=dict(name="Locatif · Simulateur immobilier",short_name="Locatif",lang="fr",description="Crédit, revenus locatifs et effort d’épargne",id="./",scope="./",start_url="./",display="standalone",theme_color="#103834",background_color="#f4f6f7",icons=[])
for size in [192,512]:
    path=dist/('icon-%d.png'%size)
    if not path.exists():
        from PIL import Image,ImageDraw
        img=Image.new('RGB',(size*3,size*3),'#103834')
        a=ImageDraw.Draw(img)
        for pts in [[(8,29),(8,16),(18,8),(28,16),(28,29),(8,29),(8,25)],[(13,29),(13,19),(18,15),(23,19),(23,29)],[(18,29),(18,21)]]:
            a.line([(round(x*size/12),round(y*size/12)) for x,y in pts],fill='#d2f29c',width=round(size/6),joint='curve')
        img.resize((size,size),Image.Resampling.LANCZOS).save(path)
    manifest['icons'].append(dict(src='./'+path.name,sizes=f'{size}x{size}',type='image/png',purpose='any maskable'))
write(dist/'manifest.webmanifest',json.dumps(manifest,ensure_ascii=False,indent=2))
write(dist/'sw.js',"""const CACHE='locatif-v1-"""+hashlib.sha256(html.encode()).hexdigest()[:14]+"""';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install', e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('locatif-v1-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const key=ASSETS.find(k=>new URL(k,self.registration.scope).pathname===u.pathname);
 if(!key)return;
 e.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(e.request);
 if(response.ok&&!response.redirected)await cache.put(key,response.clone());return response}
 catch{return (await cache.match(key))||Response.error()}})());
});
""")
if (base/'LIRE-MOI.txt').exists():
    with zipfile.ZipFile(out/'Locatif-V4.0.zip','w',zipfile.ZIP_DEFLATED) as z:
        for f in ['LIRE-MOI.txt','three.min.js','THREE-LICENSE.txt','flux.js','ville.js','v3.js','learn.js','v3compare.js','v3compare.css','v3.css','test-bridge.cjs','test-flux.cjs','test-v3-ui.cjs','sci.js','sci-ui.js','sci-ui.css','patrimoine.css','patrimoine.js','test-sci.cjs','advanced.js','test-fiscal21.cjs','horizon.js','horizon.css','test-horizon.cjs','local.js','local.css','test-personal.cjs','regimes.js','regimes.css','study.js','test-regimes.cjs','house.js','house.css','test-house.cjs','timeline.js','timeline.css','test-timeline.cjs','fiscal.js','fiscal.css','aide.js','residence.png','objets.png','app.js','engine.js','resale.js','investment.js','decision.css','decision.js','deal.js','policy.css','policy.js','test-rules.cjs','test-deal.cjs','test-resale.cjs','test-investment.cjs','export.js','test-engine.cjs','shell.html','theme.css','build.py','lancer.py','Demarrer.cmd']:
            if (base/f).exists():z.write(base/f,'Locatif/'+f)
        for f in ['pessimiste-ui.js','pessimiste.css','test-pessimiste.cjs','test-pessimiste-ui.cjs','test-migration-ui.cjs','risk-ui.js','risk.css','test-risques.cjs','test-risques-ui.cjs','test-fiscal-cases.cjs','test-readings-ui.cjs','catalogue-update.js','catalogue-v1-ref.json','project-compare.js','projects-ui.js','projects.css','test-project-compare.cjs','test-projects-ui.cjs','estimates.js','estimates-ui.js','estimates.css','charges.js','charge-scene.js','charges-ui.js','charges.css','test-estimates.cjs','test-estimates-ui.cjs','test-charges.cjs','test-charges-ui.cjs','catalogue-38230.json','listing.js','listing-ui.js','listing.css','fiche-ui.js','fiche.css','test-listing.cjs','test-listing-ui.cjs','accueil.js','accueil-ui.js','accueil.css','test-accueil.cjs','test-accueil-ui.cjs','maquettes.js','circuits.js','test-circuits.cjs','test-ville.cjs']:
            if (base/f).exists():z.write(base/f,'Locatif/'+f)
        z.write(out/'Locatif-V4.0.html','Locatif/Locatif-V4.0.html')
        for f in dist.iterdir():z.write(f,'Locatif/locatif/dist/'+f.name)
print('Locatif',len(html))
