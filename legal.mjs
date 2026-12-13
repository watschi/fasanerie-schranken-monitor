const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function legal(env){
 const {OPERATOR,ADDRESS,PUBLIC_EMAIL,HOSTING_NOTICE,SOURCE_URL}=env
 const ready=[OPERATOR,ADDRESS,HOSTING_NOTICE].every(s=>s?.trim())&&/^\S+@\S+\.\S+$/.test(PUBLIC_EMAIL||'')
 const source=SOURCE_URL?.startsWith('https://')?'<p><a href="'+escape(SOURCE_URL)+'">Quellcode und Lizenz</a></p>':''
 if(env.PUBLIC_SITE==='true'&&(!ready||!source))throw Error('Betreiberangaben, Hosting-Hinweis oder Quellcode-Link fehlen')
 const contact=ready?[OPERATOR,ADDRESS,PUBLIC_EMAIL].map(escape).join('<br>'):'Lokale Vorschau · Betreiberangaben fehlen'
 const pages={
  '/impressum':['Impressum',`<h2>Anbieter und Kontakt</h2><p>${contact}</p>
   <p>Fasanerie Schranken Monitor ist ein unabhängiges, nichtkommerzielles Projekt. Die Schätzungen beruhen auf Zugdaten und ersetzen keine Signale vor Ort.</p>
   ${source}<p><a href="/datenschutz">Datenschutz</a></p>`],
  '/datenschutz':['Datenschutz',`<h2>Verantwortlich</h2><p>${contact}</p>
   <h2>Bereitstellung der Website</h2>
   <p>Beim Aufruf verarbeitet die Serverinfrastruktur technisch erforderliche Verbindungsdaten wie IP-Adresse, Zeitpunkt, angeforderte Seite und Browserinformationen. Zweck ist der sichere und zuverlässige Betrieb. Rechtsgrundlage ist unser berechtigtes Interesse daran nach Art. 6 Abs. 1 Buchst. f DSGVO. Ohne diese Übertragung ist der Abruf nicht möglich.</p>
   <p>${escape(HOSTING_NOTICE||'Lokale Vorschau · Hosting noch nicht beschrieben')}</p>
   <h2>Zugprognose</h2>
   <p>Der Server ruft für alle Besucher dieselben öffentlichen Fahrplandaten bei Transitous ab. Er leitet weder deine IP-Adresse noch deine Eingaben weiter. Nur der Server fragt Transitous an. Fußweg und manuelle Zeiten bleiben im Arbeitsspeicher der Seite bis zum Neuladen oder Schließen. Die App nutzt keine Analysewerkzeuge, Werbecookies oder Standortabfragen. Sie zählt nur die eigenen Fahrplanabrufe ohne Besucherkennung.</p>
   <p>Externe Links führen erst beim Anklicken zum jeweiligen Anbieter. Dort gelten dessen Datenschutzinformationen.</p>
   <h2>Deine Rechte</h2>
   <p>Du kannst unter den gesetzlichen Voraussetzungen Auskunft, Berichtigung, Löschung, Einschränkung und gegebenenfalls Datenübertragbarkeit verlangen. Du kannst dich bei einer Datenschutzaufsichtsbehörde beschweren.</p>
   <p><b>Widerspruch</b> Aus Gründen deiner besonderen Situation kannst du einer Verarbeitung auf Grundlage berechtigter Interessen jederzeit widersprechen. Wende dich dafür an den oben genannten Kontakt.</p>
   <a href="/impressum">Impressum</a>`]
 }
 return Object.fromEntries(Object.entries(pages).map(([path,[title,body]])=>[path,
  `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Fasanerie Schranken Monitor</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="/style.css"><main><p><a href="/">← Fasanerie Schranken Monitor</a> · <a href="/lizenzen">Lizenzen</a></p><h1>${title}</h1><section>${body}</section></main></html>`]))
}
