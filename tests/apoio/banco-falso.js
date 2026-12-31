/* Banco de mentira para os testes: troca o Supabase dentro do navegador.
   Nenhum teste da mesa toca no banco de verdade. */
(() => {
  const q = new URLSearchParams(location.search);
  const MASTER='00000000-0000-0000-0000-00000000000a', PLAYER='00000000-0000-0000-0000-00000000000b';
  const uid = window.__ROLE === 'jogador' ? PLAYER : MASTER;
  const M='11111111-1111-1111-1111-111111111111';
  const now = new Date().toISOString();
  const db = window.__db = {
    access_requests:[{user_id:uid,email:'t@t.test',display_name:'Teste',status:'approved',tier:window.__TIER||'bronze'}],
    mesas:[{id:M,name:'Mesa de teste',system:'arcano',owner_id:MASTER,invite_code:'x',created_at:now}],
    mesa_members:[{mesa_id:M,user_id:MASTER,role:'mestre',display_name:'Mestre',joined_at:now},{mesa_id:M,user_id:PLAYER,role:'jogador',display_name:'Jogador',joined_at:now}],
    mesa_npcs:[{id:'npc1',mesa_id:M,title:'Guarda',visible:true,fields:{},combat:{cur:3,max:10,conds:['Sangrando']},created_at:now}],
    mesa_messages:[],mesa_state:[],mesa_images:[],mesa_secret_rolls:[],mesa_notes:[],mesa_codex:[],mesa_combates:[],combate_mapas:[],master_palette:[],index_config:[],
    characters:[{id:'char1',user_id:PLAYER,mesa_id:M,name:'Lia',attributes:{},skills:[],hp:{Corpo:'20'},mana:'10/10',magic:{resolved:true,isMage:true,accepted:true},identity:{},vitals:{hp:{Corpo:{cur:20,max:20}},mana:{cur:2,max:10}},inventory:[],spells:[{refId:'mag1',name:'Raio'},{refId:'mag2',name:'Cura'},{refId:'mag3',name:'Sussurro'}],statuses:[],created_at:now}],
    stories:[
      {id:'mag1',tab:'Magias',title:'Raio',summary:'',subtype:'',tags:[],created_at:now,fields:{Custo:'5',CustoUnidade:'MP',Combate:{uso:'ataque',acao:'acao',alvos:'inimigos',alcance:30,forma:'alvo',dano:[{dados:'1d4',tipo:'magico'}]}}},
      {id:'mag2',tab:'Magias',title:'Cura',summary:'',subtype:'',tags:[],created_at:now,fields:{Combate:{uso:'efeito',acao:'acao',alvos:'todos',alcance:30,forma:'alvo',dano:[{dados:'3d6',tipo:'cura'}]}}},
      {id:'mag3',tab:'Magias',title:'Sussurro',summary:'',subtype:'',tags:[],created_at:now,fields:{Combate:{uso:'efeito',acao:'livre',alvos:'todos',alcance:30,forma:'alvo',dano:[{dados:'1d2',tipo:'cura'}]}}},
      {id:'raca1',tab:'Racas',title:'Povo de Teste',summary:'',image:'assets/images/Logo.webp',subtype:'',tags:[],created_at:now,fields:{}},
      {id:'besta3',tab:'Bestiario',title:'Sem Rosto',summary:'',image:'',subtype:'',tags:[],created_at:now,fields:{}},
      {id:'besta2',tab:'Bestiario',title:'Vela Nova',summary:'',image:'assets/images/Logo.webp?x=/stories/a-1798800000000.webp',subtype:'',tags:[],created_at:now,fields:{}},
      {id:'besta1',tab:'Bestiario',title:'Dragao',summary:'',image:'assets/images/bestiary/cao-de-pavio.webp',subtype:'',tags:[],created_at:now,fields:{PartesHP:[{name:'Corpo',hp:'200'}],Atributos:{'Força':20,Destreza:18},Habilidades:[{name:'Mordida',description:'x',combat:{uso:'ataque',alcance:1,dano:[{dados:'4d6',tipo:'fisico'}]}}]}}]
  };
  db.stories.push(...(window.__EXTRA || []));
  // Como o gatilho do banco: toda gravação do combate recebe um carimbo novo.
  let tick0=Date.now(); const stamp=window.__stamp=(r)=>{r.updated_at=new Date(++tick0).toISOString();return r;};
  const log = window.__log = []; const listeners = []; window.__echo = 120; window.__lat = 40;
  const wait = (ms) => new Promise(r=>setTimeout(r,ms)); const cp = (x)=>JSON.parse(JSON.stringify(x));
  const emit = (table,type,n,o)=>{ if(table==='mesa_combates'&&n) stamp(n); const a=n&&cp(n),b=o&&cp(o); if(window.__semColunas&&type==='UPDATE'&&table==='mesa_combates') window.__semColunas.forEach(k=>delete a[k]); /* o Supabase omite coluna grande que não mudou */ setTimeout(()=>listeners.forEach(l=>{ if(l.f.table===table&&(l.f.event==='*'||l.f.event===type)) l.cb({eventType:type,new:a,old:b}); }),window.__echo); };
  window.__emit = emit;
  class Q { constructor(t){this.t=t;this.fl=[];this.op='select';this.cols='*';}
    select(c){ if(this.op==='select'&&c) this.cols=c; return this;} insert(r){this.op='insert';this.r=r;return this;} update(r){this.op='update';this.r=cp(r);return this;} upsert(r){this.op='insert';this.r=r;return this;} delete(){this.op='delete';return this;}
    eq(k,v){this.fl.push(x=>x[k]===v);return this;} in(k,v){this.fl.push(x=>v.includes(x[k]));return this;}
    order(){return this;} limit(){return this;} single(){this.s=1;return this;} maybeSingle(){this.s=1;return this;} gt(){return this;} lt(){return this;} gte(){return this;} neq(){return this;} is(){return this;} not(){return this;} or(){return this;}
    then(a,b){return this.run().then(a,b);}
    async run(){ await wait(window.__lat); const T=db[this.t]||(db[this.t]=[]); let rows;
      if(this.op==='insert'){ rows=[].concat(this.r).map(r=>({id:crypto.randomUUID(),created_at:new Date().toISOString(),...(this.t==='mesa_messages'?{user_id:uid}:{}),...cp(r)})); if(this.t==='mesa_combates') rows.forEach(stamp); T.push(...rows); rows.forEach(r=>emit(this.t,'INSERT',r)); }
      else { rows=T.filter(x=>this.fl.every(f=>f(x)));
        if(this.op==='update') rows.forEach(r=>{Object.assign(r,cp(this.r));emit(this.t,'UPDATE',r);});
        if(this.op==='delete'){ db[this.t]=T.filter(x=>!rows.includes(x)); rows.forEach(r=>emit(this.t,'DELETE',null,r)); } }
      if(this.op!=='select') log.push([this.op,this.t]);
      let out=cp(rows);
      if(this.t==='mesa_members'&&/mesa:/.test(this.cols)) out=out.map(r=>({role:r.role,mesa:cp(db.mesas[0])}));
      if(this.t==='stories'&&this.op==='select'&&this.cols!=='*'){const c=this.cols.split(',');out=out.map(r=>Object.fromEntries(c.filter(k=>k in r).map(k=>[k,r[k]])));}
      return {data:this.s?(out[0]||null):out,error:null}; } }
  const moveOf=(p)=>Math.max(0,(p.move||1)+(p.mods||[]).filter(m=>['Movimento','Destreza'].includes(m.stat)).reduce((s,m)=>s+m.valor,0));
  const gap=(ax,ay,as,bx,by,bs)=>Math.max(0,bx-(ax+as),ax-(bx+bs),by-(ay+as),ay-(by+bs));
  const side=(p)=>p.lado||(p.owner||p.kind==='char'?'j':'m'); const tick=(l)=>(l||[]).filter(e=>(e.turnos||0)!==1).map(e=>e.turnos>1?{...e,turnos:e.turnos-1}:e);
  // Transcrição das funções SQL do banco
  const rpc={
    combate_mover(c,a){const i=c.pieces.findIndex(p=>p.id===a.p_piece),pc=c.pieces[i];const cur=c.status==='ativo'&&c.turn.order[c.turn.index]===a.p_piece;let oa=c.turn.oa||[];
      if(cur){c.turn.moveLeft=Math.max(0,c.turn.moveLeft-Math.max(a.p_cost,0));c.pieces.forEach(q=>{if(q.id===pc.id||q.down||q.x==null||side(q)===side(pc)||(q.reactedRound||0)===c.turn.round)return;if(gap(pc.x,pc.y,pc.size||1,q.x,q.y,q.size||1)===0&&gap(a.p_x,a.p_y,pc.size||1,q.x,q.y,q.size||1)>0)oa=oa.concat({by:q.id,target:pc.id});});c.turn.oa=oa;}
      pc.x=a.p_x;pc.y=a.p_y;},
    combate_correr(c){const p=c.pieces.find(p=>p.id===c.turn.order[c.turn.index]);if(c.turn.actions<=0)throw Error('A ação já foi usada');c.turn.moveLeft+=Math.max(1,moveOf(p));c.turn.actions--;},
    combate_iniciativa(c,a){const p=c.pieces.find(p=>p.id===a.p_piece);p.initRoll=a.p_roll;p.da=a.p_da;},
    combate_acao(c,a){const cur=c.turn.order[c.turn.index];if(['acao','extra','livre'].includes(a.p_mode)){if(cur!==a.p_actor)throw Error('Não é o turno desta peça');if(a.p_mode==='acao'){if(c.turn.actions<=0)throw Error('A ação já foi usada');c.turn.actions--;}if(a.p_mode==='extra')c.turn.attacks--;}else c.turn.oa=(c.turn.oa||[]).filter(e=>e.by!==a.p_actor);
      (a.p_updates||[]).forEach(u=>{const p=c.pieces.find(p=>p.id===u.piece);if(!p)return;['hp','mp','mods','effects','down'].forEach(k=>{if(k in u)p[k]=u[k];});});},
    combate_fim_turno(c){const o=c.turn.order;const p=c.pieces.find(p=>p.id===o[c.turn.index]);if(p){p.mods=tick(p.mods);p.effects=tick(p.effects);}let idx=c.turn.index,r=c.turn.round,t=0,n;do{idx++;t++;if(idx>=o.length){idx=0;r++;}n=c.pieces.find(p=>p.id===o[idx]);if(n&&!n.down)break;}while(t<=o.length);c.turn={...c.turn,index:idx,round:r,moveLeft:moveOf(n||{}),actions:1,attacks:0,oa:[]};}
  };
  const client={auth:{getSession:async()=>({data:{session:window.__ROLE==='fora'?null:{user:{id:uid,email:'t@t.test',user_metadata:{}}}}}),onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}};},signOut:async()=>({})},
    from:(t)=>new Q(t), storage:{from:(b)=>({upload:async(p)=>{(window.__subiu=window.__subiu||[]).push(p);return {data:{path:p},error:null}},getPublicUrl:(p)=>({data:{publicUrl:window.__subiu?.includes(p)?`${window.ARCANO_CONFIG?.supabaseUrl||''}/storage/v1/object/public/${b}/${p}`:''}}),remove:async()=>({})})},
    async rpc(n,a){await wait(window.__lat);log.push(['rpc',n]);const c=db.mesa_combates.find(x=>x.id===(a&&a.p_id));if(!rpc[n]||!c)return{data:null,error:{message:'rpc '+n}};try{rpc[n](c,cp(a));emit('mesa_combates','UPDATE',c);return{data:{ok:true},error:null};}catch(e){return{data:null,error:{message:e.message}};}},
    channel(){const ch={on(k,f,cb){if(k==='postgres_changes')listeners.push({f,cb});return ch;},subscribe(cb){setTimeout(()=>cb&&cb('SUBSCRIBED'),10);return ch;},track(){},send(){},presenceState:()=>({}),unsubscribe(){}};return ch;},removeChannel(){} };
  window.supabase={createClient:()=>client};
})();
