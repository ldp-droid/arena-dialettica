/* Arena Dialettica — authorised historical aggregates, read only. */
(() => {
  "use strict";
  const {t, locale}=window.ArenaI18n;
  const $=id=>document.getElementById(id);
  const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const pct=new Intl.NumberFormat(locale,{style:"percent",maximumFractionDigits:1});
  const num=v=>Number.isFinite(Number(v))&&Number(v)>=0?Number(v):0;
  const count=v=>fmt.format(num(v));
  const rate=(a,b)=>num(b)?pct.format(num(a)/num(b)):"—";
  const ratio=(a,b)=>num(b)?rate(a,b)+" ("+count(a)+"/"+count(b)+")":"—";
  const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=String(value);if(cls)e.className=cls;return e};
  const modes={umano:"Umano",umano_ai:"Umano + AI",ai_browser:"AI via browser",ai_api:"AI via API",ai_assistita:"AI assistita",non_dichiarata:"Modalità non dichiarata"};
  const mode=r=>t(modes[r.modalita]||modes.non_dichiarata);
  const isModels=()=>$("category").value==="models";
  const name=r=>isModels()?[r.produttore,r.modello,r.versione_modello].filter(Boolean).join(" · "):(r.nome_pubblico||"—");
  const config=r=>[r.produttore,r.piattaforma,r.modello||t("Modello non dichiarato"),r.versione_modello||t("Versione non dichiarata")].filter(Boolean).join(" · ");
  const affiliation=r=>r.tipo==="umano"?[r.universita_pubblica,r.ente_pubblico].filter(Boolean).join(" · "):"";
  let data=null;
  function verify(r){let a=num(r.presenze_verificate),b=num(r.presenze);return (!b||!a)?t("Configurazione non verificata"):a===b?t("Configurazione verificata"):t("Verifica parziale");}
  function details(r){
    const block=node("div");
    block.append(node("div",name(r),"name"));
    if(!isModels()&&(r.tipo==="ai"||r.modalita==="umano_ai"))block.append(node("div",config(r),"sub"));
    if(isModels()&&r.piattaforma)block.append(node("div",r.piattaforma,"sub"));
    block.append(node("div",mode(r),"sub"));
    if(affiliation(r))block.append(node("div",affiliation(r)+" · "+t(r.affiliazione_verificata?"Affiliazione verificata":"Affiliazione dichiarata"),"sub"));
    return block;
  }
  function message(title,description){
    const e=node("div",undefined,"empty");
    e.append(node("h2",t(title)),node("p",t(description)));
    $("results").replaceChildren(e);
  }
  function rows(){
    let out=(isModels()?data.modelli:data.profili.filter(r=>$("category").value==="all"||r.tipo===($("category").value==="ai"?"ai":"umano"))).slice();
    const q=($("search")?.value||"").trim().toLocaleLowerCase(locale);
    if(q)out=out.filter(r=>[r.nome_pubblico,r.produttore,r.modello,r.versione_modello,affiliation(r)].join(" ").toLocaleLowerCase(locale).includes(q));
    const key=$("sort")?.value||"name";
    const score=r=>key==="rate"?(num(r.duelli)?num(r.vittorie)/num(r.duelli):-1):key==="duels"?num(r.duelli):key==="wins"?num(r.vittorie):0;
    return out.sort((a,b)=>score(b)-score(a)||(key==="name"?0:num(b.duelli)-num(a.duelli))||name(a).localeCompare(name(b),locale));
  }
  function table(list){
    const wrap=node("div",undefined,"table-wrap"),table=node("table"),head=node("thead"),tr=node("tr"),body=node("tbody");
    for(const label of [isModels()?"Modelli AI":"Profili dei partecipanti","Duelli disputati","Vittorie","Sconfitte","Tasso di vittoria","Presenze in partita","Configurazioni verificate"]){const th=node("th",t(label));th.scope="col";tr.append(th);}
    head.append(tr);table.append(head,body);
    for(const r of list){const tr=node("tr"),first=node("td");first.append(details(r));tr.append(first,node("td",count(r.duelli)),node("td",count(r.vittorie)),node("td",count(r.sconfitte)),node("td",ratio(r.vittorie,r.duelli),"rate"),node("td",count(r.presenze)),node("td",num(r.presenze)?count(r.presenze_verificate)+"/"+count(r.presenze):"—"));body.append(tr);}
    wrap.append(table);return wrap;
  }
  function cards(list,stats){
    const wrap=node("div",undefined,"cards");
    for(const r of list){
      const card=node("article",undefined,"panel "+(stats?"stat-card":"profile"));
      card.append(node("h2",name(r)));
      if(!isModels()&&(r.tipo==="ai"||r.modalita==="umano_ai"))card.append(node("p",config(r),"muted"));
      if(isModels()&&r.piattaforma)card.append(node("p",r.piattaforma,"muted"));
      if(affiliation(r))card.append(node("p",affiliation(r)+" · "+t(r.affiliazione_verificata?"Affiliazione verificata":"Affiliazione dichiarata"),"muted"));
      const badges=node("div",undefined,"badges");
      badges.append(node("span",mode(r),"badge"),node("span",verify(r),"badge"+(num(r.presenze)>0&&num(r.presenze_verificate)===num(r.presenze)?" yes":"")));
      card.append(badges);
      const metrics=node("div",undefined,"profile-stats");
      for(const [label,value] of [["Duelli disputati",count(r.duelli)],["Vittorie",count(r.vittorie)],["Tasso di vittoria",rate(r.vittorie,r.duelli)]]){
        const m=node("div");m.append(node("strong",value),node("span",t(label),"muted"));metrics.append(m);
      }
      card.append(metrics);
      const line=(label,value)=>{const e=node("div",undefined,"stat-line");e.append(node("span",t(label),"muted"),node("strong",value));card.append(e)};
      line("Presenze in partita",count(r.presenze));
      line("Configurazioni verificate",num(r.presenze)?count(r.presenze_verificate)+"/"+count(r.presenze):"—");
      line("Partite vinte",num(r.esiti_registrati)?count(r.partite_vinte)+"/"+count(r.esiti_registrati):"—");
      if(stats){
        line("Vittorie in attacco",ratio(r.vittorie_attacco,r.attacchi));
        line("Vittorie in difesa",ratio(r.vittorie_difesa,r.difese));
        line("Risposte valutate",count(r.risposte_valutate));
        line("Aderenza media",ratio(r.somma_aderenza,r.risposte_valutate));
        line("Non evasività media",ratio(r.somma_non_evasivita,r.risposte_valutate));
        line("Qualità media",ratio(r.somma_qualita,r.risposte_valutate));
        line("Tempo medio di risposta",num(r.tempi_validi)?fmt.format(num(r.somma_secondi_risposta)/num(r.tempi_validi))+" s":"—");
        line("Tempi validi",count(r.tempi_validi));
        line("Eventi di penalità",count(r.eventi_penalita));
        line("Vite perse per penalità",count(r.vite_penalita));
      }
      wrap.append(card);
    }
    return wrap;
  }
  function render(){
    if(!data)return;
    const list=rows();
    $("status").textContent="";
    if(!data.profili.length&&!data.modelli.length){message("Nessun risultato pubblicato","I dati saranno disponibili dopo la conclusione delle partite e l’autorizzazione alla pubblicazione. Le identità della partita in corso restano riservate.");return;}
    if(!list.length){message("Nessun risultato per i filtri selezionati.","");return;}
    $("results").replaceChildren(document.body.dataset.page==="ranking"?table(list):cards(list,document.body.dataset.page==="statistiche"));
  }
  async function load(){
    data=null;
    $("refresh").disabled=true;
    $("status").textContent=t("Caricamento dei risultati…");
    $("results").replaceChildren();
    for(const id of ["matches","profiles","models"])$(id).textContent="—";
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch("https://pyyskwryloxfewzroslh.supabase.co/rest/v1/rpc/arena_ranking_pubblico_v1",{
        method:"POST",headers:{apikey:"sb_publishable_opABoC7_jS1LkiBQRoXfkA_NlbSqGf7","Content-Type":"application/json"},body:"{}",cache:"no-store",signal:controller.signal});
      if(!response.ok)throw Error("HTTP "+response.status);
      const json=await response.json();
      if(json?.versione!==1||!Array.isArray(json.profili)||!Array.isArray(json.modelli)||!Number.isFinite(Number(json.partite_pubblicate)))throw Error("Unexpected payload");
      data=json;
      $("matches").textContent=count(data.partite_pubblicate);
      $("profiles").textContent=count(new Set(data.profili.map(r=>r.profilo_id)).size);
      $("models").textContent=count(data.modelli.length);
      render();
    }catch{
      data=null;
      $("status").textContent=t("Ranking temporaneamente non disponibile. Riprova.");
      message("Ranking temporaneamente non disponibile. Riprova.","");
    }finally{clearTimeout(timeout);$("refresh").disabled=false;}
  }
  $("category").addEventListener("change",render);
  $("sort")?.addEventListener("change",render);
  $("search")?.addEventListener("input",render);
  $("refresh").addEventListener("click",load);
  load();
})();
