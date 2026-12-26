(() => {
  'use strict';

  // ======================================================================
  // 1. ESTADO: fonte única. Inputs escrevem aqui; nada mais guarda valor.
  // ======================================================================
  const DEFAULTS = {
    VI: 0, VA: 0, renda: 0, prazo_obra: 0,
    financiamento: 0, fgts: 0, subsidio: 0,
    ato: 0, risco_max: 0.25,
    parcelas_obra: 0, chaves_parcela: 0,
    reforcos_qtd: 0, reforco_parcela: 0,
    pos_chave_pct: 0, parcelas_pos_chave: 0,
    cliente: '',
  };
  const state = { ...DEFAULTS };
  const EMPTY = '-';

  // ======================================================================
  // 2. UTILS: parse pt-BR e formatação BRL / %
  // ======================================================================
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtMoney = n => (Number.isFinite(n) ? brl.format(n) : EMPTY);
  const fmtPct = n => (Number.isFinite(n) ? (n * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%' : EMPTY);
  const fmtMoneyInput = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // "1.234,56" | "1234,56" | "1234.56" -> 1234.56
  function parseMoney(str, percent = false) {
    if (typeof str !== 'string') return 0;
    let s = str.trim().replace(/[^\d.,-]/g, '');
    if (!s) return 0;
    // remove separador de milhar (.) e usa , como decimal, se houver ,
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (!percent && /^-?\d{1,3}(?:\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  }
  // "25,001" (percent) -> 0.25001
  function parsePct(str) { return parseMoney(str, true) / 100; }
  function parseInt10(str) {
    const n = /^\d+$/.test(str.trim()) ? Number(str) : 0;
    return Number.isFinite(n) ? n : 0;
  }

  const PARSERS = { money: parseMoney, pct: parsePct, int: parseInt10 };

  // ======================================================================
  // 3. ENGINE: função pura. Fórmulas EXATAS do XLSX (ordem preservada).
  //    Correção aplicada: risco usa campo editável risco_max (não 0.25 fixo).
  // ======================================================================
  function compute(s) {
    const VI = s.VI, VA = s.VA;
    // base = MIN(VI, VA), ignorando zeros (campo não preenchido)
    const nums = [VI, VA].filter(x => x > 0);
    const base = nums.length ? Math.min(...nums) : 0;

    const pct_financ = base > 0 ? s.financiamento / base : NaN;
    const subtotal_financ = s.financiamento + s.fgts + s.subsidio;
    const sobra_construtora = VI - subtotal_financ;
    const status_proposta = 'PROPOSTA CERTA!'; // verdadeiro por construção

    const pos_chave_total = VI * s.pos_chave_pct;
    const reforco_total = s.reforcos_qtd > 0 ? s.reforco_parcela * s.reforcos_qtd : 0;
    const carteira_obra = sobra_construtora - pos_chave_total - reforco_total - s.chaves_parcela - s.ato;
    const parcela_mensal_obra = s.parcelas_obra > 0 && carteira_obra >= 0 ? carteira_obra / s.parcelas_obra : NaN;
    const parcela_pos_chave = s.parcelas_pos_chave > 0 ? pos_chave_total / s.parcelas_pos_chave : NaN;

    const risco_max = s.risco_max >= 0 ? s.risco_max : 0.25;
    const risco_total = VI > 0 ? (sobra_construtora - s.ato) / VI : NaN;
    const risco_ok = Number.isFinite(risco_total) ? risco_total <= risco_max : true;
    const status_risco = risco_ok ? 'RISCO OK' : 'ATENÇÃO! AUMENTAR ATO!';
    const margem_risco = risco_ok || !Number.isFinite(risco_total) ? NaN : (risco_total - risco_max) * VI;

    const sugestao_max = s.renda * 1.2;

    const p = s.prazo_obra;
    let regra_reforco;
    if (p >= 36) regra_reforco = 'PODE ATÉ 3 REFORÇOS';
    else if (p >= 22) regra_reforco = 'PODE ATÉ 2 REFORÇOS';
    else if (p >= 12) regra_reforco = 'PODE 1 REFORÇO';
    else if (p > 0) regra_reforco = 'NÃO PODE REFORÇO';
    else regra_reforco = EMPTY;

    // checksum: soma de tudo que o cliente paga deve fechar em VI
    const pagoEmParcelas = (valor, quantidade) => Number.isFinite(valor) ? parseMoney(fmtMoneyInput(valor)) * quantidade : 0;
    const total_pago = subtotal_financ + s.ato + reforco_total + s.chaves_parcela
      + pagoEmParcelas(parcela_mensal_obra, s.parcelas_obra)
      + pagoEmParcelas(parcela_pos_chave, s.parcelas_pos_chave);

    return {
      pct_financ, subtotal_financ, sobra_construtora, status_proposta,
      pos_chave_total, reforco_total, carteira_obra, parcela_mensal_obra, parcela_pos_chave,
      risco_total, risco_ok, status_risco, margem_risco, sugestao_max, regra_reforco, total_pago,
    };
  }

  // ======================================================================
  // 4. RENDER: pinta [data-out] e [data-badge] a partir do resultado.
  //    Só textContent (nome do cliente é digitado: nunca vai pra innerHTML).
  // ======================================================================
  const OUT = {
    // engine
    pct_financ:        r => fmtPct(r.pct_financ),
    subtotal_financ:   r => fmtMoney(r.subtotal_financ),
    sobra_construtora: r => fmtMoney(r.sobra_construtora),
    pos_chave_total:   r => fmtMoney(r.pos_chave_total),
    reforco_total:     r => fmtMoney(r.reforco_total),
    carteira_obra:     r => fmtMoney(r.carteira_obra),
    parcela_mensal_obra: r => fmtMoney(r.parcela_mensal_obra),
    parcela_pos_chave: r => fmtMoney(r.parcela_pos_chave),
    risco_total:       r => fmtPct(r.risco_total),
    regra_reforco:     r => r.regra_reforco,
    total_pago:        r => fmtMoney(r.total_pago),
    // espelhos de inputs (para painel/apresentação)
    VI_top:      (r, s) => s.VI > 0 ? fmtMoney(s.VI) : EMPTY,
    VI_present:  (r, s) => fmtMoney(s.VI),
    ato_out:     (r, s) => fmtMoney(s.ato),
    chaves_out:  (r, s) => fmtMoney(s.chaves_parcela),
    financiamento_out: (r, s) => fmtMoney(s.financiamento),
    fgts_out:    (r, s) => fmtMoney(s.fgts),
    subsidio_out:(r, s) => fmtMoney(s.subsidio),
    sugestao_max:(r, s) => fmtMoney(r.sugestao_max),
    cli_present: (r, s) => s.cliente || '\u00a0',
  };

  const outEls = Array.from(document.querySelectorAll('[data-out]'));
  const badgeEls = Array.from(document.querySelectorAll('[data-badge]'));

  function setOut(key, txt) {
    const el = document.querySelector(`[data-out="${key}"]`);
    if (el) el.textContent = txt;
  }

  function render() {
    const r = compute(state);

    outEls.forEach(el => {
      const fn = OUT[el.dataset.out];
      if (!fn) return;
      // saídas com <small> embutido (apresentação): troca o texto e devolve o <small>
      const small = el.querySelector('small');
      el.textContent = fn(r, state);
      if (small) el.append(small);
    });

    setOut('regra_reforco_hint', r.regra_reforco);
    setOut('parcelas_obra_lbl', state.parcelas_obra > 0 ? `× ${state.parcelas_obra} meses` : 'parcela mensal');
    setOut('parcelas_pos_lbl', state.parcelas_pos_chave > 0 ? `× ${state.parcelas_pos_chave} meses` : 'parcela mensal');
    setOut('reforco_desc', state.reforcos_qtd > 0 ? `${state.reforcos_qtd}× ${fmtMoney(state.reforco_parcela)}` : EMPTY);

    // badge de risco (verde/vermelho + margem)
    badgeEls.forEach(el => {
      el.classList.toggle('ok', r.risco_ok);
      el.classList.toggle('warn', !r.risco_ok);
      el.textContent = !r.risco_ok && Number.isFinite(r.margem_risco)
        ? `${r.status_risco}  +${fmtMoney(r.margem_risco)}`
        : r.status_risco;
    });

    // nota do checksum
    if (state.VI <= 0) setOut('checksum_note', '');
    else {
      const diff = r.total_pago - state.VI;
      // cada parcela arredonda até meio centavo; acima disso é erro de verdade
      const folga = 0.005 * (state.parcelas_obra + state.parcelas_pos_chave) + 0.005;
      setOut('checksum_note', Math.abs(diff) < 0.005 ? 'Fecha exatamente com o valor do imóvel.'
        : Math.abs(diff) <= folga ? `Fecha. ${fmtMoney(Math.abs(diff))} de arredondamento das parcelas: ajustar na última.`
          : `Diferença de ${fmtMoney(diff)}: revisar.`);
    }
  }

  // ======================================================================
  // 5. RASCUNHO: a proposta em andamento sobrevive a recarregar a página
  //    (sessionStorage: some ao fechar a aba, não fica no aparelho)
  // ======================================================================
  const DRAFT_KEY = 'financiamento:draft';
  const fieldInputs = Array.from(document.querySelectorAll('input[data-field]'));
  const clienteInput = document.getElementById('cliente-nome');

  function saveDraft() {
    const values = {};
    fieldInputs.forEach(i => { if (i.value) values[i.dataset.field] = i.value; });
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ values, cliente: state.cliente })); } catch { /* sem storage: segue */ }
  }

  function restoreDraft() {
    let draft;
    try { draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null'); } catch { draft = null; }
    if (!draft || typeof draft !== 'object') return;
    const values = draft.values && typeof draft.values === 'object' ? draft.values : {};
    fieldInputs.forEach(i => {
      const v = values[i.dataset.field];
      if (typeof v !== 'string') return;
      i.value = v.slice(0, 40);
      if (!i.value.trim()) return;
      state[i.dataset.field] = (PARSERS[i.dataset.type] || parseMoney)(i.value);
    });
    if (typeof draft.cliente === 'string') {
      state.cliente = draft.cliente.slice(0, 120);
      clienteInput.value = state.cliente;
    }
  }

  function setVI(vi) {
    state.VI = parseMoney(fmtMoneyInput(vi));
    const viInput = document.querySelector('[data-field="VI"]');
    if (viInput) {
      viInput.value = fmtMoneyInput(vi);
      viInput.classList.remove('vi-flash');
      void viInput.offsetWidth; // reinicia a animação
      viInput.classList.add('vi-flash');
    }
    render();
    saveDraft();
  }

  // ======================================================================
  // 6. BINDING: um listener delegado. data-field + data-type -> state.
  // ======================================================================
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset && el.dataset.field) {
      const parse = PARSERS[el.dataset.type] || parseMoney;
      state[el.dataset.field] = el.value.trim() ? parse(el.value) : DEFAULTS[el.dataset.field];
      render();
      saveDraft();
    }
  });

  clienteInput.addEventListener('input', e => {
    state.cliente = e.target.value;
    render();
    saveDraft();
  });

  // formata campos de dinheiro ao sair (blur): não interfere na digitação
  document.addEventListener('blur', e => {
    const el = e.target;
    if (el.dataset && el.dataset.field && el.dataset.type === 'money' && el.value.trim()) {
      const n = parseMoney(el.value);
      el.value = n ? fmtMoneyInput(n) : '';
      state[el.dataset.field] = parseMoney(el.value);
      render();
      saveDraft();
    }
  }, true);

  // ======================================================================
  // 7. AÇÕES: apresentar / fechar / imprimir / nova proposta
  // ======================================================================
  const present = document.getElementById('present');
  const btnPresent = document.getElementById('btn-present');
  const openPresent = () => { render(); present.classList.add('show'); document.getElementById('btn-close-present').focus(); };
  const closePresent = () => { if (!present.classList.contains('show')) return; present.classList.remove('show'); btnPresent.focus(); };
  btnPresent.addEventListener('click', openPresent);
  document.getElementById('btn-close-present').addEventListener('click', closePresent);
  document.getElementById('btn-print').addEventListener('click', () => window.print());

  function resetAll() {
    Object.assign(state, DEFAULTS);
    fieldInputs.forEach(i => { i.value = ''; });
    clienteInput.value = '';
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* sem storage */ }
    render();
  }

  document.getElementById('btn-reset').addEventListener('click', () => {
    const dlg = document.getElementById('confirmDialog');
    if (!dlg || typeof dlg.showModal !== 'function') {
      if (window.confirm('Limpar tudo e começar nova proposta?')) resetAll();
      return;
    }
    dlg.returnValue = '';
    dlg.addEventListener('close', () => { if (dlg.returnValue === 'ok') resetAll(); }, { once: true });
    dlg.showModal();
    document.getElementById('confirmCancel').focus();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) closePresent();
  });

  // ======================================================================
  // 8. INTEGRAÇÃO COM O MAPA
  //    ?vi=<preço> no primeiro carregamento; depois, postMessage 'set-vi'
  //    (mesma origem apenas) troca o valor sem apagar o resto da proposta.
  // ======================================================================
  restoreDraft();

  const viParam = parseFloat(new URLSearchParams(location.search).get('vi'));
  if (Number.isFinite(viParam) && viParam > 0) setVI(viParam);

  window.addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    const data = e.data;
    if (data && data.type === 'set-vi' && Number.isFinite(data.vi) && data.vi > 0) setVI(data.vi);
  });

  render();

  if (window.parent !== window) window.parent.postMessage({ type: 'financing-ready' }, location.origin);
})();
