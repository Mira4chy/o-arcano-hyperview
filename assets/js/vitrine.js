/* O Arcano — vitrine (página de quem ainda não entrou)
   Funções que ainda não existem têm `pronto: false`: aparecem inteiras, mas o clique não faz nada.
   Para mostrar um selo "Em breve" nelas, troque SELO_EM_BREVE para true. */
(() => {
  'use strict';
  const SELO_EM_BREVE = false;

  const { img: arte, arquivo, dados: ARTES } = window.ArcanoArtes;
  const { html: sigilo, vivo: sigiloVivo } = window.ArcanoSigilo;
  const { html: carta, romano } = window.ArcanoCarta;
  const ico = (d, t = 20) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const selo = (pronto) => (!pronto && SELO_EM_BREVE ? '<span class="vt-selo">Em breve</span>' : '');

  /* Cartas da capa. A do meio dá a cor da página. */
  const HEROIS = [
    { id: 'arcano-estrela', fundo: '#1b1748' },
    { id: 'arcano-sacerdotisa', fundo: '#30124a' },
    { id: 'arcano-mago', fundo: '#24124a' },
    { id: 'arcano-sol', fundo: '#3d0f26' },
    { id: 'arcano-mundo', fundo: '#0e2a3d' }
  ];

  const MESAS = [
    { nome: 'As Cinzas de Valdrek', arte: 'arcano-torre', sistema: 'Arcano', dia: 'Sexta', hora: '20h', vagas: 2, total: 5, idade: '16', texto: 'A torre se abriu numa noite de raios, e algo antigo saiu dela.' },
    { nome: 'O Brejo Não Devolve', arte: 'arcano-temperanca', sistema: 'Arcano', dia: 'Sábado', hora: '15h', vagas: 1, total: 4, idade: '14', texto: 'Investigação e horror num vilarejo que perdeu as crianças.' },
    { nome: 'Rota do Sal Negro', arte: 'arcano-carro', sistema: 'Outro', dia: 'Domingo', hora: '18h', vagas: 3, total: 6, idade: '12', texto: 'Uma caravana, um mapa errado e a floresta que muda à noite.' },
    { nome: 'Primeira Fogueira', arte: 'arcano-louco', n: 0, sistema: 'Arcano', dia: 'Sábado', hora: '10h', vagas: 4, total: 5, idade: 'Livre', texto: 'Aventura curta para quem nunca jogou. O Mestre ensina tudo.' },
    { nome: 'Vidro e Lamento', arte: 'arcano-diabo', sistema: 'Arcano', dia: 'Sexta', hora: '21h', vagas: 1, total: 4, idade: '18', texto: 'Um baile, uma traição e uma ave que repete segredos.' }
  ];

  /* A faixa clara: cartas que não aparecem no resto da página. */
  const BARALHO = ['morte', 'imperatriz', 'lua', 'forca', 'eremita', 'enamorados', 'imperador', 'justica', 'julgamento', 'hierofante', 'roda', 'enforcado'].map((x) => `arcano-${x}`);

  const FERRAMENTAS = [
    { id: 'ficha', nome: 'Fichas', pronto: true, texto: 'Atributos, vida por parte do corpo, mana e itens. O Mestre e os jogadores veem a mesma ficha, na hora.' },
    { id: 'voz', nome: 'Falar como personagem', pronto: true, texto: 'Troque quem está falando: seu personagem, um NPC ou você mesmo. Dá para sussurrar só para uma pessoa.' },
    { id: 'mapa', nome: 'Mapas e masmorras', pronto: true, texto: 'Desenhe, suba uma imagem ou sorteie uma masmorra pronta. Guarde os melhores na sua biblioteca.' },
    { id: 'notas', nome: 'Anotações', pronto: true, texto: 'As da mesa todo mundo lê. O Mestre tem um caderno separado para cada NPC.' },
    { id: 'agenda', nome: 'Agenda de sessões', pronto: false, texto: 'Marque o próximo encontro, veja quem confirmou e receba o lembrete no celular e no Discord.' },
    { id: 'cronica', nome: 'Crônicas', pronto: false, texto: 'Transforme a sessão em história e publique no perfil da mesa, com os melhores momentos.' }
  ];

  const LOJA = [
    { nome: 'Dado do Eclipse', tipo: 'Dado', cores: ['#33206b', '#a88af5', '#efe7ff'], preco: 350 },
    { nome: 'Dado de Lacre', tipo: 'Dado', cores: ['#5a1010', '#f4583f', '#ffe3d6'], preco: 350 },
    { nome: 'Dado Osso Antigo', tipo: 'Dado', cores: ['#b9aa8b', '#efe5cd', '#2b2418'], preco: 200 },
    { nome: 'Dado Noite Funda', tipo: 'Dado', cores: ['#0d1530', '#33478c', '#cdd9ff'], preco: 350 }
  ];

  const PERGUNTAS = [
    ['Preciso instalar alguma coisa?', 'Não. Abre no navegador do computador e do celular. É só criar a conta e entrar na mesa.'],
    ['Nunca joguei RPG. Consigo?', 'Sim. As mesas para iniciantes avisam no anúncio, e a ficha faz as contas por você.'],
    ['Posso usar outro sistema de regras?', 'Chat, dados, mapa e anotações funcionam com qualquer sistema. O livro completo, com magias e criaturas, é o do Arcano.'],
    ['O que muda na assinatura?', 'A conta grátis joga sem limite e pode ser Mestre de até 2 mesas. A assinatura tira esse limite e libera a personalização.'],
    ['É seguro para menores?', 'Toda mesa pública tem classificação indicativa, e dá para denunciar ou bloquear alguém em dois toques.']
  ];

  /* ── Peças de desenho ─────────────────────────── */
  function dadoSVG([escuro, medio, claro], n = 20) {
    return `<svg class="vt-dado" viewBox="0 0 120 130" role="img" aria-label="Dado de vinte lados">
      <polygon points="60,4 112,34 112,96 60,126 8,96 8,34" fill="${medio}"/>
      <polygon points="8,34 28,88 8,96" fill="${escuro}" opacity=".55"/><polygon points="112,34 92,88 112,96" fill="${escuro}" opacity=".85"/>
      <polygon points="28,88 92,88 60,126" fill="${escuro}" opacity=".7"/><polygon points="8,96 28,88 60,126" fill="${escuro}" opacity=".85"/><polygon points="112,96 92,88 60,126" fill="${escuro}"/>
      <polygon points="60,4 60,30 8,34" fill="${claro}" opacity=".45"/><polygon points="60,4 60,30 112,34" fill="${escuro}" opacity=".3"/>
      <polygon points="60,30 92,88 28,88" fill="${claro}" opacity=".2"/><g fill="none" stroke="${claro}" stroke-opacity=".55" stroke-width="1.4" stroke-linejoin="round"><path d="M60 4v26M8 34l52-4 52 4M8 34l20 54M112 34L92 88M60 30L28 88h64zM8 96l20-8 32 38 32-38 20 8"/></g>
      <text x="60" y="75" text-anchor="middle" font-size="27" font-weight="800" fill="${claro}" font-family="Alegreya Sans, sans-serif">${n}</text></svg>`;
  }

  const PAINEIS = {
    ficha: () => `
      <div class="vt-ficha">
        <div class="vt-ficha__topo">${arte('retrato-lia', { sizes: '96px' })}<div><strong>Lia Vantes</strong><span>Maga errante, nível 4</span></div></div>
        ${[['Cabeça', 8, 10, 'seiva'], ['Tronco', 22, 30, 'seiva'], ['Braço direito', 4, 12, 'corte'], ['Mana', 14, 18, 'mana']].map(([n, a, b, c]) => `<div class="vt-barra"><span>${n}</span><i><b style="width:${(a / b) * 100}%;background:var(--${c})"></b></i><em>${a}/${b}</em></div>`).join('')}
        <div class="vt-ficha__atr">${[['Força', 3], ['Destreza', 5], ['Mente', 7], ['Espírito', 6]].map(([n, v]) => `<span><b>${v}</b>${n}</span>`).join('')}</div>
      </div>`,
    voz: () => `
      <div class="vt-conversa">
        <p style="--q:#c6b0ff"><b>Lia</b><span>— Não toca no sino. Ele responde.</span></p>
        <p style="--q:#ff9c86"><b>O Abade</b><span>— Tarde demais, menina. Ele já ouviu vocês entrarem.</span></p>
        <p class="is-sussurro" style="--q:#d0c6de"><b>Mestre para Teo</b><span>Você reconhece a voz. É a do seu irmão.</span></p>
        <p style="--q:#7db8f7"><b>Teo</b><span><i>dá um passo para trás e apaga a tocha</i></span></p>
      </div>`,
    mapa: () => `<div class="vt-planta" data-vt-planta></div>`,
    notas: () => `
      <div class="vt-notas"><article><h4>Da mesa</h4><p>O ferreiro mentiu sobre a chave.</p><p>Devemos 40 moedas à Irmã Coral.</p><p>Não acender fogo perto da ponte.</p></article>
      <article class="is-minha"><h4>Só minhas</h4><p>Teo sabe mais do que diz.</p><p>Guardar o sino para o final.</p></article></div>`,
    agenda: () => `
      <div class="vt-agenda"><div class="vt-agenda__dia"><b>Sexta</b><strong>20h</strong><span>Sessão 12, As Cinzas de Valdrek</span></div>
      <ul>${[['Lia', 'Confirmou', 1], ['Teo', 'Confirmou', 1], ['Bento', 'Talvez', 0], ['Nara', 'Confirmou', 1]].map(([n, s, ok]) => `<li class="${ok ? 'is-ok' : ''}"><span>${n}</span><em>${s}</em></li>`).join('')}</ul>
      <button type="button" class="bt bt--lacre" data-nada>Confirmar presença</button></div>`,
    cronica: () => `
      <article class="vt-cronica">${arte('cena-cronica', { sizes: '(max-width: 800px) 90vw, 520px' })}
      <div><h4>A noite em que a catedral andou</h4><p>Quando o sino bateu pela terceira vez, ninguém correu. Teo contou os passos: sete, e a torre já cobria a lua.</p><button type="button" class="bt bt--p" data-nada>Ler a crônica</button></div></article>`
  };

  const mesaHTML = (m) => `
    <article class="vt-anuncio" data-sistema="${m.sistema}" data-dia="${m.dia}" data-idade="${m.idade}">
      <div class="vt-anuncio__arte">${carta({ numero: m.n === 0 ? '0' : romano(m.n || ARTES[m.arte].n), nome: m.nome, img: arte(m.arte, { sizes: '300px' }) })}<span class="vt-idade" data-i="${m.idade}" title="Classificação indicativa">${m.idade === 'Livre' ? 'L' : m.idade}</span></div>
      <h3 class="vt-sr">${m.nome}</h3><p>${m.texto}</p>
      <dl><div><dt>Quando</dt><dd>${m.dia}, ${m.hora}</dd></div><div><dt>Vagas</dt><dd>${m.vagas} de ${m.total}</dd></div></dl>
      <button type="button" class="bt" data-nada>Pedir para entrar</button>
    </article>`;

  function html() {
    const h = HEROIS[2];
    return `
    <div class="vt" style="--fundo:${h.fundo}">
      <header class="vt-topo" data-vt-topo>
        <a class="vt-marca" href="#topo" data-vt-ir="topo"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="16" cy="16" r="6.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M1 19.5C9 21 23 17 31 12.5c-6 6.5-20 11-30 7z" fill="currentColor"/></svg>O Arcano</a>
        <nav aria-label="Seções">${[['mesa', 'A mesa'], ['mural', 'Mural'], ['mundo', 'O mundo'], ['loja', 'Loja'], ['assinatura', 'Assinatura']].map(([id, n]) => `<a href="#${id}" data-vt-ir="${id}">${n}</a>`).join('')}</nav>
        <div class="vt-topo__acoes"><button type="button" class="bt bt--vazio" data-vt-porta="login">Entrar</button><button type="button" class="bt bt--lacre" data-vt-porta="request">Criar conta</button></div>
      </header>

      <main>
      <section class="vt-hero" id="vt-topo">
        <div class="vt-hero__texto">
          <h1>Sua mesa de RPG inteira num lugar só</h1>
          <p>Chat, fichas, dados e combate em mapa, no computador e no celular. Crie a mesa, mande o link e jogue hoje.</p>
          <div class="vt-hero__acoes"><button type="button" class="bt bt--lacre bt--g" data-vt-porta="request">Criar conta grátis</button><a class="bt bt--vazio bt--g" href="#mural" data-vt-ir="mural">Achar uma mesa</a></div>
        </div>
        <div class="vt-leque" data-vt-leque role="group" aria-label="Arcanos: toque numa carta para trazê-la à frente">
          ${sigiloVivo('O Arcano')}
          ${HEROIS.map((x, i) => `<button type="button" data-vt-heroi="${i}" aria-label="${ARTES[x.id].nome}">${carta({ numero: romano(ARTES[x.id].n), nome: ARTES[x.id].nome, img: arte(x.id, { sizes: '(max-width: 860px) 60vw, 380px', extra: i === 2 ? 'fetchpriority="high"' : '' }) })}</button>`).join('')}
        </div>
      </section>

      <section class="vt-faixa vt-mesa" id="vt-mesa">
        <div class="vt-cabeca"><h2>Experimente a mesa agora</h2><p>Arraste a Lia pelo mapa e role os dados. A névoa abre conforme ela anda, e tem algo no corredor.</p></div>
        <div class="vt-jogo">
          <div class="vt-tabuleiro" data-vt-tabuleiro></div>
          <div class="vt-lateral">
            <ol class="vt-chat" data-vt-chat aria-live="polite"></ol>
            <div class="vt-dados" role="group" aria-label="Rolar dados">${[4, 6, 8, 12, 20].map((d) => `<button type="button" class="bt" data-vt-dado="${d}">d${d}</button>`).join('')}</div>
          </div>
        </div>
      </section>

      <section class="vt-faixa vt-ferramentas" id="vt-ferramentas">
        <div class="vt-ferr__lista" role="tablist" aria-label="Ferramentas da mesa">
          <h2>O que tem dentro de cada mesa</h2>
          ${FERRAMENTAS.map((f, i) => `<button type="button" role="tab" id="vt-t-${f.id}" aria-controls="vt-painel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-vt-ferr="${f.id}">${f.nome}${selo(f.pronto)}</button>`).join('')}
        </div>
        <div class="vt-ferr__painel" id="vt-painel" role="tabpanel" aria-labelledby="vt-t-ficha"><div data-vt-visual></div><p data-vt-texto></p></div>
      </section>

      <section class="vt-faixa vt-mural" id="vt-mural">
        <div class="vt-cabeca"><h2>Sem grupo? Tem mesa com vaga</h2><p>O mural mostra quem está procurando jogador. Escolha pelo dia, pelo sistema e pela classificação.</p></div>
        <div class="vt-filtros" role="group" aria-label="Filtrar mesas">
          ${[['todas', 'Todas'], ['dia:Sexta', 'Sexta'], ['dia:Sábado', 'Sábado'], ['dia:Domingo', 'Domingo'], ['sistema:Arcano', 'Sistema Arcano'], ['idade:Livre', 'Classificação livre']].map(([v, n], i) => `<button type="button" class="bt bt--p" data-vt-filtro="${v}" aria-pressed="${i === 0}">${n}</button>`).join('')}
        </div>
        <div class="vt-anuncios" data-vt-anuncios tabindex="0" aria-label="Mesas abertas">${MESAS.map(mesaHTML).join('')}</div>
        <p class="vt-nota">Mesas de exemplo.</p>
      </section>

      <section class="vt-mundo" id="vt-mundo">
        <div class="vt-cabeca"><h2>Cada mesa nasce sob um arcano</h2><p>Ao criar a mesa, você tira uma carta, e ela vira a capa da campanha. Não gostou? Tire outra. Dentro, o Livro do Arcano já traz povos, magias, itens e criaturas prontos para o mapa.</p></div>
        <div class="vt-galeria" tabindex="0" aria-label="Cartas do baralho">${BARALHO.map((id) => `<figure>${carta({ numero: romano(ARTES[id].n), nome: ARTES[id].nome, img: arte(id, { sizes: '(max-width: 700px) 72vw, 340px' }), classe: 'carta--tinta' })}</figure>`).join('')}</div>
        <button type="button" class="bt bt--tinta bt--g" data-vt-porta="request">Tirar a minha carta</button>
      </section>

      <section class="vt-faixa vt-gente" id="vt-comunidade">
        <div class="vt-perfil">
          <div class="vt-perfil__capa">${arte('cena-perfil', { sizes: '(max-width: 860px) 92vw, 480px' })}</div>
          <div class="vt-perfil__corpo">${arte('retrato-nara', { sizes: '104px' })}<h3>Nara Quill</h3><span>@naraquill, Mestre Oficial</span>
          <p>Mestra horror lento e gente que mente bem. Aceita iniciantes.</p><button type="button" class="bt bt--p" data-nada>Seguir</button></div>
        </div>
        <div class="vt-gente__texto"><h2>Seu nome fica conhecido</h2>
          <ul>${[
            ['Perfil público', 'Seu @usuário, suas mesas, suas crônicas e os personagens que você já viveu.'],
            ['Ligado ao Discord', 'Entre com a conta do Discord. O bot avisa da sessão e de mesa nova com vaga.'],
            ['Mesas oficiais e eventos', 'Aventuras da equipe do Arcano, com Mestre Oficial e data marcada.'],
            ['Respeito levado a sério', 'Classificação em toda mesa, bloqueio e denúncia que chega direto na moderação.']
          ].map(([t, d]) => `<li><strong>${t}${selo(false)}</strong><span>${d}</span></li>`).join('')}</ul>
          <button type="button" class="bt" data-nada>${ico('<path d="M8 17c-2 0-4-1-5-2 0-4 1-7 3-10l4-1 1 2h2l1-2 4 1c2 3 3 6 3 10-1 1-3 2-5 2l-1-2H9z"/><path d="M9 12h.01M15 12h.01"/>')}Entrar com Discord</button>
        </div>
      </section>

      <section class="vt-faixa vt-loja" id="vt-loja">
        <div class="vt-cabeca"><h2>Dados, molduras e fundos com a sua cara</h2><p>Tudo na loja é visual. Nada ali deixa um personagem mais forte.</p></div>
        <div class="vt-prateleira">${LOJA.map((x) => `<article>${dadoSVG(x.cores)}<h3>${x.nome}</h3><button type="button" class="bt bt--p" data-nada aria-label="Comprar ${x.nome} por ${x.preco} lascas"><svg viewBox="0 0 16 20" width="11" height="14" aria-hidden="true"><path d="M8 0l8 8-8 12L0 8z" fill="var(--arcana)"/><path d="M8 0v20L0 8z" fill="#fff" opacity=".25"/></svg>${x.preco}</button></article>`).join('')}</div>
      </section>

      <section class="vt-assina" id="vt-assinatura">
        <div class="vt-assina__preco"><h2>Jogar é grátis. A assinatura abre o resto.</h2>
          <p><strong>R$ 29,90</strong> por mês, ou R$ 299 por ano</p><button type="button" class="bt bt--tinta bt--g" data-nada>Assinar</button></div>
        <table><thead><tr><th scope="col"><span class="vt-sr">Recurso</span></th><th scope="col">Grátis</th><th scope="col">Assinante</th></tr></thead><tbody>
          ${[['Jogar em mesas', 'Sem limite', 'Sem limite'], ['Ser Mestre', '2 mesas', 'Sem limite'], ['Chat, fichas, dados e mapa', 'Sim', 'Sim'], ['Moldura e fundo de perfil', 'Não', 'Sim'], ['Moeda da loja todo mês', 'Não', 'Sim']].map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}
        </tbody></table>
      </section>

      <section class="vt-faixa vt-app" id="vt-app">
        <div class="vt-fone" aria-hidden="true"><div class="vt-fone__tela"><div class="vt-fone__mapa" data-vt-fone></div><div class="vt-fone__vez"><b>Sua vez, Lia</b><span>4 quadrados, 1 ação</span></div><div class="vt-fone__acoes"><i>Atacar</i><i>Magia</i><i>Correr</i></div></div></div>
        <div><h2>A sessão continua no celular</h2><p>O mapa ocupa a tela e as ações ficam no polegar. Dá para jogar do ônibus, da cama ou da mesa de verdade, com o celular do lado dos dados.</p>
          <div class="vt-lojas"><button type="button" class="bt bt--claro bt--g" data-nada>App para Android</button><button type="button" class="bt bt--claro bt--g" data-nada>App para iPhone</button></div></div>
      </section>

      <section class="vt-faixa vt-duvidas" id="vt-duvidas"><h2>Perguntas de quem está chegando</h2>
        <div>${PERGUNTAS.map(([p, r]) => `<details><summary>${p}</summary><p>${r}</p></details>`).join('')}</div></section>

      <section class="vt-final">${arte('cena-ritual', { sizes: '100vw' })}
        <div><h2>Chame seu grupo</h2><p>A conta é grátis e a mesa fica pronta em um minuto.</p><button type="button" class="bt bt--lacre bt--g" data-vt-porta="request">Criar conta grátis</button></div></section>
      </main>

      <footer class="vt-rodape"><strong>O Arcano</strong>
        <nav aria-label="Rodapé">${['Termos de uso', 'Privacidade', 'Regras da comunidade', 'Suporte no Discord'].map((n) => `<button type="button" data-nada>${n}</button>`).join('')}</nav>
        <div role="group" aria-label="Idioma">${['Português', 'Español', 'English'].map((n, i) => `<button type="button" data-nada ${i === 0 ? 'aria-current="true"' : ''}>${n}</button>`).join('')}</div></footer>
      <canvas class="vt-ceu" aria-hidden="true"></canvas>
    </div>`;
  }

  /* ── Mesa de brinquedo ─────────────────────────── */
  const MAPA = [
    '##############', '#....#.......#', '#....#..~~...#', '#.......~~...#', '#....#.......#', '###.##...##.##', '#............#', '#..#....#....#', '##############'
  ];
  const L = MAPA[0].length, A = MAPA.length;
  const parede = (x, y) => !MAPA[y] || !MAPA[y][x] || MAPA[y][x] === '#';
  const sorteio = (n) => { const b = new Uint32Array(1); crypto.getRandomValues(b); return (b[0] % n) + 1; };

  function visao(px, py, alcance = 5) {
    const v = new Set();
    for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
      if (Math.hypot(x - px, y - py) > alcance + .4) continue;
      let livre = true; const n = Math.max(Math.abs(x - px), Math.abs(y - py));
      for (let i = 1; i < n && livre; i++) if (parede(Math.round(px + ((x - px) * i) / n), Math.round(py + ((y - py) * i) / n))) livre = false;
      if (livre) v.add(y * L + x);
    }
    return v;
  }

  function montaTabuleiro(root) {
    const caixa = root.querySelector('[data-vt-tabuleiro]');
    const chat = root.querySelector('[data-vt-chat]');
    const pecas = [
      { id: 'lia', nome: 'Lia', x: 2, y: 2, arte: 'retrato-lia', cor: 'var(--arcana)', vida: 100, minha: true },
      { id: 'teo', nome: 'Teo', x: 1, y: 3, arte: 'retrato-teo', cor: 'var(--mana)', vida: 70 },
      { id: 'cao', nome: 'Cão de Pavio', x: 10, y: 6, cor: 'var(--corte)', vida: 100, inimigo: true }
    ];
    caixa.style.setProperty('--l', L); caixa.style.setProperty('--a', A);
    caixa.innerHTML = `<div class="vt-chao">${MAPA.join('').split('').map((c, i) => `<i class="${c === '#' ? 'p' : c === '~' ? 'a' : ''} n" data-i="${i}"></i>`).join('')}</div>
      <div class="vt-circulo">${sigilo('cao de pavio')}</div>
      ${pecas.map((p) => `<button type="button" class="vt-peca ${p.minha ? 'is-minha' : ''}" data-p="${p.id}" style="--cor:${p.cor}" aria-label="${p.minha ? 'Lia, sua peça. Use as setas para andar.' : p.nome}">${p.arte ? `<img src="${arquivo(p.arte).mini}" alt="" draggable="false" style="object-position:${arquivo(p.arte).foco}">` : `<span class="vt-fera">${sigilo('cao de pavio')}</span>`}<b><i></i></b></button>`).join('')}`;
    const casas = [...caixa.querySelectorAll('.vt-chao i')];
    const el = (p) => caixa.querySelector(`[data-p="${p.id}"]`);
    const abertas = new Set(); const dito = new Set();
    const lia = pecas[0], cao = pecas[2];
    const diz = (quem, texto, cor, extra = '') => {
      const li = document.createElement('li'); li.style.setProperty('--q', cor); li.innerHTML = `<b>${quem}</b><span>${texto}</span>${extra}`;
      chat.append(li); while (chat.children.length > 30) chat.firstChild.remove(); chat.scrollTop = chat.scrollHeight;
    };
    const umaVez = (k, f) => { if (!dito.has(k)) { dito.add(k); f(); } };
    const perto = () => Math.max(Math.abs(lia.x - cao.x), Math.abs(lia.y - cao.y)) === 1;
    const desenha = () => {
      const v = visao(lia.x, lia.y); v.forEach((i) => abertas.add(i));
      casas.forEach((c, i) => { c.classList.toggle('n', !abertas.has(i)); c.classList.toggle('m', abertas.has(i) && !v.has(i)); });
      pecas.forEach((p) => { const e = el(p); e.style.setProperty('--x', p.x); e.style.setProperty('--y', p.y); e.style.setProperty('--v', `${p.vida}%`); e.classList.toggle('is-oculta', !p.minha && p.id !== 'teo' && !v.has(p.y * L + p.x)); e.classList.toggle('is-caida', p.vida <= 0); });
      if (v.has(cao.y * L + cao.x)) umaVez('viu', () => { caixa.classList.add('is-visto'); diz('Mestre', 'Uma cauda acesa se ergue no escuro. O Cão de Pavio viu você.', '#ff9c86'); });
      if (perto() && cao.vida > 0) umaVez('perto', () => diz('Mestre', 'Ele rosna. É a sua vez.', '#ff9c86', '<button type="button" class="bt bt--lacre bt--p" data-vt-ataque>Atacar</button>'));
    };
    const anda = (x, y) => { if (parede(x, y) || pecas.some((p) => p !== lia && p.vida > 0 && p.x === x && p.y === y)) return false; lia.x = x; lia.y = y; desenha(); return true; };

    const eu = el(lia); let arr = null;
    eu.addEventListener('pointerdown', (e) => { arr = { r: caixa.getBoundingClientRect() }; eu.setPointerCapture(e.pointerId); eu.classList.add('is-arrasto'); });
    eu.addEventListener('pointermove', (e) => { if (!arr) return; const { r } = arr; const x = Math.floor(((e.clientX - r.left) / r.width) * L), y = Math.floor(((e.clientY - r.top) / r.height) * A);
      // Anda uma casa por vez, para não atravessar parede.
      for (let i = 0; i < 12 && (lia.x !== x || lia.y !== y); i++) { const dx = Math.sign(x - lia.x), dy = Math.sign(y - lia.y); if (!((dx && dy && !parede(lia.x + dx, lia.y) && !parede(lia.x, lia.y + dy) && anda(lia.x + dx, lia.y + dy)) || (dx && anda(lia.x + dx, lia.y)) || (dy && anda(lia.x, lia.y + dy)))) break; } });
    ['pointerup', 'pointercancel'].forEach((t) => eu.addEventListener(t, () => { arr = null; eu.classList.remove('is-arrasto'); }));
    eu.addEventListener('keydown', (e) => { const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (d) { e.preventDefault(); anda(lia.x + d[0], lia.y + d[1]); } });
    // Tocar numa casa já vista: a Lia anda até lá pelo caminho mais curto.
    let passeio = 0;
    caixa.querySelector('.vt-chao').addEventListener('click', (e) => {
      const fim = Number(e.target.dataset.i); if (!abertas.has(fim) || e.target.classList.contains('p')) return;
      const ini = lia.y * L + lia.x, veio = new Map([[ini, -1]]), fila = [ini];
      while (fila.length && !veio.has(fim)) { const i = fila.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const x = (i % L) + dx, y = Math.floor(i / L) + dy, k = y * L + x; if (!veio.has(k) && !parede(x, y) && abertas.has(k) && !pecas.some((p) => p !== lia && p.vida > 0 && p.x === x && p.y === y)) { veio.set(k, i); fila.push(k); } }); }
      if (!veio.has(fim)) return; const passos = []; for (let i = fim; i !== ini; i = veio.get(i)) passos.unshift(i);
      const vez = ++passeio; const passo = () => { if (vez !== passeio || arr || !passos.length) return; const i = passos.shift(); if (anda(i % L, Math.floor(i / L))) setTimeout(passo, 150); }; passo();
    });

    root.addEventListener('click', (e) => {
      const d = e.target.closest('[data-vt-dado]');
      if (d) { const n = Number(d.dataset.vtDado); const r = sorteio(n); diz('Você', `rolou 1d${n}`, 'var(--arcana)', `<strong class="${r === n ? 'is-max' : ''}">${r}</strong>`); }
      const at = e.target.closest('[data-vt-ataque]');
      if (at) {
        at.remove(); if (!perto() || cao.vida <= 0) { dito.delete('perto'); diz('Mestre', 'Longe demais. Chegue ao lado dele.', '#ff9c86'); return; }
        const r = sorteio(20), acerta = r >= 8; if (acerta) cao.vida = Math.max(0, cao.vida - 35 - sorteio(20));
        diz('Lia', acerta ? 'acertou o golpe' : 'errou o golpe', 'var(--arcana)', `<strong class="${acerta ? 'is-max' : ''}">${r}</strong>`);
        const alvo = el(cao); if (acerta) { alvo.classList.remove('is-dano'); void alvo.offsetWidth; alvo.classList.add('is-dano'); }
        desenha();
        setTimeout(() => (cao.vida > 0 ? diz('Mestre', acerta ? 'A chama dele falha, mas ele não recua.' : 'Os dentes dele passam perto.', '#ff9c86', '<button type="button" class="bt bt--lacre bt--p" data-vt-ataque>Atacar de novo</button>') : diz('Mestre', 'A cauda se apaga. O corredor fica em silêncio, e a porta ao norte range.', '#ff9c86')), 500);
      }
    });
    diz('Mestre', 'O ar cheira a pavio queimado. A tocha de vocês alcança pouco.', '#ff9c86');
    diz('Teo', '— Vai na frente. Eu cubro a porta.', 'var(--mana)');
    desenha();
  }

  /* Planta sorteada: salas ligadas por corredores, a mesma ideia do gerador da mesa. */
  function sorteiaPlanta(alvo) {
    const W = 26, H = 15, g = Array.from({ length: H }, () => Array(W).fill(0)); const salas = [];
    for (let k = 0; k < 40 && salas.length < 7; k++) { const w = 3 + sorteio(4), h = 2 + sorteio(3), x = sorteio(W - w - 2), y = sorteio(H - h - 2); if (salas.some((s) => x < s.x + s.w + 1 && x + w + 1 > s.x && y < s.y + s.h + 1 && y + h + 1 > s.y)) continue; salas.push({ x, y, w, h }); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = 1; }
    salas.sort((a, b) => a.x - b.x); const c = (s) => [Math.floor(s.x + s.w / 2), Math.floor(s.y + s.h / 2)];
    salas.slice(1).forEach((s, i) => { let [x, y] = c(salas[i]); const [X, Y] = c(s); while (x !== X) { g[y][x] = g[y][x] || 2; x += Math.sign(X - x); } while (y !== Y) { g[y][x] = g[y][x] || 2; y += Math.sign(Y - y); } });
    let q = ''; g.forEach((l, y) => l.forEach((v, x) => { if (v) q += `<rect x="${x}" y="${y}" width="1" height="1" style="animation-delay:${x * 18}ms"/>`; }));
    alvo.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Masmorra sorteada com ${salas.length} salas">${q}</svg><button type="button" class="bt" data-vt-sorteia>Sortear outra</button>`;
  }

  /* Fagulhas que sobem do fogo da mesa. O ponto do fogo acompanha o recorte da imagem. */
  function brasas(secao) {
    const img = secao.querySelector('img'), caixa = document.createElement('div'); caixa.className = 'vt-brasas'; caixa.setAttribute('aria-hidden', 'true');
    caixa.innerHTML = Array.from({ length: 18 }, (_, i) => `<i style="--x:${sorteio(220) - 110}px;--v:${sorteio(120) - 60}px;--t:${3 + sorteio(40) / 10}s;--e:-${i * .37}s;--r:${2 + sorteio(3)}px"></i>`).join('');
    const poe = () => { const W = secao.clientWidth, H = secao.clientHeight, k = Math.max(W / 1672, H / 941), [fx, fy] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100); caixa.style.left = `${(W - 1672 * k) * fx + 1672 * k * .642}px`; caixa.style.top = `${(H - 941 * k) * fy + 941 * k * .58}px`; };
    poe(); addEventListener('resize', poe); secao.insertBefore(caixa, img.nextSibling);
  }

  /* ── Ligar tudo ────────────────────────────────── */
  function mount(gate, abrirPorta) {
    const root = gate.querySelector('.vt'); if (!root || root.dataset.pronto) return; root.dataset.pronto = '1';
    const calmo = matchMedia('(prefers-reduced-motion: reduce), (max-width: 760px)').matches;
    const visual = root.querySelector('[data-vt-visual]'), texto = root.querySelector('[data-vt-texto]');

    const leque = root.querySelector('[data-vt-leque]'), cartas = [...leque.querySelectorAll('[data-vt-heroi]')];
    let frente = 2;
    const heroi = (i) => {
      frente = i; root.style.setProperty('--fundo', HEROIS[i].fundo);
      cartas.forEach((c, k) => { let d = k - i; if (d > 2) d -= 5; if (d < -2) d += 5; c.style.setProperty('--d', d); c.style.setProperty('--a', Math.abs(d)); c.style.zIndex = String(5 - Math.abs(d)); c.setAttribute('aria-pressed', String(!d)); });
    };
    heroi(2);
    window.ArcanoCeu?.monta(root.querySelector('.vt-ceu'));
    // Passar o dedo de lado troca a carta; no computador a da frente acompanha o mouse.
    let toque = null;
    leque.addEventListener('touchstart', (e) => { toque = e.touches[0].clientX; }, { passive: true });
    leque.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - toque; if (Math.abs(d) > 45) heroi((frente + (d < 0 ? 1 : 4)) % 5); }, { passive: true });
    if (!calmo) {
      leque.addEventListener('pointermove', (e) => { const q = leque.getBoundingClientRect(); leque.style.setProperty('--ry', `${(((e.clientX - q.left) / q.width) - .5) * 16}deg`); leque.style.setProperty('--rx', `${(.5 - ((e.clientY - q.top) / q.height)) * 12}deg`); });
      leque.addEventListener('pointerleave', () => { leque.style.setProperty('--ry', '0deg'); leque.style.setProperty('--rx', '0deg'); });
    }
    const ferramenta = (id, foco) => {
      const f = FERRAMENTAS.find((x) => x.id === id);
      root.querySelectorAll('[data-vt-ferr]').forEach((b) => { const on = b.dataset.vtFerr === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && foco) b.focus(); });
      root.querySelector('#vt-painel').setAttribute('aria-labelledby', `vt-t-${id}`);
      visual.innerHTML = PAINEIS[id](); texto.textContent = f.texto;
      const pl = visual.querySelector('[data-vt-planta]'); if (pl) sorteiaPlanta(pl);
      if (!calmo) visual.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
    };

    root.addEventListener('click', (e) => {
      const alvo = (s) => e.target.closest(s); let b;
      if ((b = alvo('[data-vt-ir]'))) { e.preventDefault(); root.querySelector(`#vt-${b.dataset.vtIr}`)?.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); }
      else if ((b = alvo('[data-vt-porta]'))) abrirPorta(b.dataset.vtPorta, b);
      else if ((b = alvo('[data-vt-heroi]'))) heroi(Number(b.dataset.vtHeroi));
      else if ((b = alvo('[data-vt-ferr]'))) ferramenta(b.dataset.vtFerr);
      else if (alvo('[data-vt-sorteia]')) sorteiaPlanta(root.querySelector('[data-vt-planta]'));
      else if ((b = alvo('[data-vt-filtro]'))) {
        const [campo, valor] = b.dataset.vtFiltro.split(':');
        root.querySelectorAll('[data-vt-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        root.querySelectorAll('.vt-anuncio').forEach((m) => { m.hidden = !!valor && m.dataset[campo] !== valor; });
        root.querySelector('[data-vt-anuncios]').scrollLeft = 0;
      }
    });
    root.querySelector('[role="tablist"]').addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = FERRAMENTAS.findIndex((f) => root.querySelector(`[data-vt-ferr="${f.id}"]`).tabIndex === 0); ferramenta(FERRAMENTAS[(i + d + FERRAMENTAS.length) % FERRAMENTAS.length].id, true); });

    const topo = root.querySelector('[data-vt-topo]');
    new IntersectionObserver(([x]) => topo.classList.toggle('is-solto', !x.isIntersecting), { rootMargin: '-80px 0px 0px' }).observe(root.querySelector('.vt-hero__texto h1'));
    if (!calmo) {
      // As cartas do mural chegam de costas e viram quando aparecem na tela.
      const olho = new IntersectionObserver((xs) => xs.filter((x) => x.isIntersecting).forEach((x, i) => { olho.unobserve(x.target); x.target.style.setProperty('--i', i); x.target.classList.replace('is-costas', 'is-virando'); }), { threshold: .3 });
      root.querySelectorAll('.vt-anuncio__arte').forEach((x) => { x.classList.add('is-costas'); olho.observe(x); });
      brasas(root.querySelector('.vt-final'));
    }
    montaTabuleiro(root); ferramenta('ficha');
    root.querySelector('[data-vt-fone]').innerHTML = `<div class="vt-chao">${MAPA.slice(1, 8).map((l) => l.slice(5, 11)).join('').split('').map((c) => `<i class="${c === '#' ? 'p' : c === '~' ? 'a' : ''}"></i>`).join('')}</div><img src="${arquivo('retrato-lia').mini}" alt="" loading="lazy" style="--x:2;--y:3;--cor:var(--arcana);object-position:${arquivo('retrato-lia').foco}"><span class="vt-fera" style="--x:4;--y:5;--cor:var(--corte)">${sigilo('cao de pavio')}</span>`;
  }

  window.ArcanoVitrine = { html, mount };
})();
