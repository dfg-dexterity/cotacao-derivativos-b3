/* ============================================================================
 * i18n-en.js — versão em inglês das ferramentas da Dexterity (?lang=en)
 * ============================================================================
 * GERADO: não editar a parte do motor. Para acrescentar ou corrigir uma tradução, editar o
 * dicionário DIC no fim do arquivo: { "texto em português": "text in English" }.
 *
 * Como funciona: a ferramenta continua escrita e calculando em português. Só quando o endereço
 * traz ?lang=en, esta camada troca o que aparece na tela:
 *  - textos e atributos (title, placeholder, aria-label, alt) pelo dicionário; {} na chave aceita
 *    qualquer valor (o {} da tradução recebe o mesmo valor, na ordem; {2} escolhe a posição);
 *  - números 1.234,56 → 1,234.56 e datas 05/01/2027 → 05 Jan 2027;
 *  - campos numéricos: a pessoa lê e digita 1,234.56; o código da ferramenta continua recebendo
 *    1.234,56. Nenhuma conta muda;
 *  - links para www.dexterityit.com.br passam a /en/…
 * Texto sem tradução aparece em português e fica em DXT_I18N.faltam (para conferência).
 * Arquivos exportados (Excel, CSV, carga SAP) e textos colados seguem o formato brasileiro.
 */
(function () {
  'use strict'
  // Página do site com a ferramenta embutida no próprio HTML (sem iframe): window.DXT_I18N_RAIZ traz o
  // seletor do bloco da ferramenta, e só ele é traduzido (o resto da página já está em inglês).
  var RAIZ = window.DXT_I18N_RAIZ
  if (!RAIZ && new URLSearchParams(location.search).get('lang') !== 'en') return

  var MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  var MES_PT = { jan: 0, fev: 1, mar: 2, abr: 3, mai: 4, jun: 5, jul: 6, ago: 7, set: 8, out: 9, nov: 10, dez: 11 }
  var MES_NOME = { janeiro: 'January', fevereiro: 'February', 'março': 'March', abril: 'April', maio: 'May', junho: 'June', julho: 'July', agosto: 'August', setembro: 'September', outubro: 'October', novembro: 'November', dezembro: 'December' }
  var ATRIBUTOS = ['title', 'placeholder', 'aria-label', 'alt', 'data-label', 'label', 'aria-valuetext', 'aria-roledescription']
  var exatas = new Map()
  var padroes = []
  var cache = new Map()
  var faltam = new Set()

  var norm = function (s) { return s.replace(/[\s\u00a0]+/g, ' ').trim() }
  var trocar = function (s) { return s.replace(/[.,]/g, function (c) { return c === '.' ? ',' : '.' }) }

  /** Números e datas no formato brasileiro → inglês. */
  function numeros(s) {
    return s
      .replace(/(^|[^\d\/])(0?[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/(\d{4})(?![\d\/])/g, function (_, a, d, m, y) {
        return a + (d.length < 2 ? '0' + d : d) + ' ' + MESES[m - 1] + ' ' + y
      })
      .replace(/(^|[^\d\/])(0[1-9]|1[0-2])\/((?:19|20)\d{2})(?![\d\/])/g, function (_, a, m, y) { return a + MESES[m - 1] + ' ' + y })
      .replace(/(^|[^\d\/])(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])(?![\d\/])/g, function (_, a, d, m) { return a + d + ' ' + MESES[m - 1] })
      .replace(/(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\/| de )(\d{4})/gi, function (_, m, y) { return MES_NOME[m.toLowerCase()] + ' ' + y })
      .replace(/(^|[^A-Za-zÀ-ú])(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\.?(\/| de |\. de )(\d{4}|\d{2})(?!\d)/gi, function (_, a, m, sep, y) {
        return a + MESES[MES_PT[m.toLowerCase()]] + (sep === '/' ? '/' : ' ') + y
      })
      .replace(/(^|[^\d.,\/A-Za-z_-]|[-−+](?=\d)|R\$|US\$)(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+,\d+)(?![\d\/]|[.,]\d)/g, function (_, a, n) { return a + trocar(n) })
      .replace(/(\d) (mil|mi|bi|tri)(?![A-Za-zÀ-ú])/g, function (_, d, u) { return d + { mil: 'k', mi: 'm', bi: 'bn', tri: 'tn' }[u] })
  }

  var ehPT = function (s) {
    return /[áéíóúãõâêôçÁÉÍÓÚÃÕÂÊÔÇ]/.test(s) || /\b(de|da|do|das|dos|em|para|por|com|sem|ou|uma|ao|dia|mais|menos|valor|taxa|data|juros|ano|anos|mês|meses|dias)\b/i.test(s)
  }

  function buscar(k) {
    if (exatas.has(k)) return exatas.get(k)
    for (var i = 0; i < padroes.length; i++) {
      var p = padroes[i]
      if (p.ini && k.slice(0, p.ini.length) !== p.ini) continue
      var m = p.re.exec(k)
      if (!m) continue
      // chave curta ("{} de {}"): só vale com número ou palavra conhecida, para não misturar línguas numa frase
      if (p.curta && !m.slice(1).every(function (x) { x = norm(x); return !/[A-Za-zÀ-ú]{2}/.test(x) || (/\d/.test(x) && x.length < 30) || exatas.has(x) })) continue
      var n = 0
      var r = p.en.replace(/\{(\d*)\}/g, function (_, idx) {
        var v = m[idx ? Number(idx) : ++n]
        return v === undefined ? '' : parte(v)
      }).replace(/(\S) ([,:;]) (?=\S)/g, '$1$2 ')
      return p.en.charAt(0) === '{' && /^[A-ZÀ-Ú]/.test(k) && /^[A-ZÀ-Ú]/.test(p.ini || '') ? r.charAt(0).toUpperCase() + r.slice(1) : r
    }
    return null
  }
  /** Pedaço variável de uma frase: traduz mantendo os espaços das pontas. */
  function parte(v) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(v)
    return m[2] ? m[1] + t(m[2]) + m[3] : v
  }
  function t(texto) {
    var k = norm(String(texto))
    if (!k) return texto
    if (cache.has(k)) return cache.get(k)
    var r = /[A-Za-zÀ-ú]/.test(k) ? buscar(k) : null
    if (r === null && /[A-Za-zÀ-ú]{2}/.test(k)) {
      // variações de escrita: maiúsculas, pontuação final, partes separadas por ponto médio
      var fim = /^([\s\S]*?)([\s]*[:.…!?*,;→←↗+–—-]+)$/.exec(k)
      if (fim && fim[1]) { var a = buscar(fim[1]); if (a !== null) r = a + fim[2] }
      if (r === null) {
        var ini = /^([^A-Za-zÀ-ú]+)([\s\S]+)$/.exec(k)
        if (ini) { var b = buscar(ini[2]); if (b !== null) r = numeros(ini[1]) + b }
      }
      if (r === null) {
        var mi = k.charAt(0).toLowerCase() + k.slice(1); var ma = k.charAt(0).toUpperCase() + k.slice(1)
        var c = buscar(mi); if (c !== null) r = c.charAt(0).toUpperCase() + c.slice(1)
        else { c = buscar(ma); if (c !== null) r = /^[A-Z][a-zé]/.test(c) ? c.charAt(0).toLowerCase() + c.slice(1) : c }
      }
      if (r === null && k === k.toUpperCase()) { var d = buscar(k.charAt(0) + k.slice(1).toLowerCase()); if (d !== null) r = d.toUpperCase() }
      if (r === null) {
        var par = /^([\s\S]+?) \(([^()]+)\)$/.exec(k)
        var perg = k.indexOf('? ')
        if (perg > 0 && exatas.has(k.slice(0, perg + 1)) && exatas.has(k.slice(perg + 2))) r = exatas.get(k.slice(0, perg + 1)) + ' ' + exatas.get(k.slice(perg + 2))
        var sep = [' · ', ' | ', ' — ', '; ', ' / ', ': ', ', '].filter(function (x) { return k.indexOf(x) > 0 })[0]
        if (r === null && sep) {
          var antes = faltam.size
          var ps = k.split(sep).map(function (x) { return t(x) })
          r = ps.join(sep)
          if (faltam.size > antes) faltam.add(k)
        } else if (r === null && par) r = t(par[1]) + ' (' + t(par[2]) + ')'
      }
    }
    if (r === null) {
      if (ehPT(k)) faltam.add(k)
      r = numeros(k)
    }
    if (cache.size > 20000) cache.clear()
    cache.set(k, r)
    return r
  }
  function traduzir(s, linhas) {
    if (linhas && /\S\s*\n\s*\S/.test(s) && !exatas.has(norm(s))) return s.split('\n').map(function (x) { return traduzir(x) }).join('\n')
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)
    if (!m[2]) return s
    var r = t(m[2])
    return r === norm(m[2]) ? s : m[1] + r + m[3]
  }

  // ------------------------------- campos numéricos ------------------------------
  var desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')
  var pronto = new WeakSet()
  var ehNumerico = function (el) {
    if (el.type !== 'text' && el.type !== 'tel' && el.type !== 'search') return false
    return el.hasAttribute('data-num') || /^(decimal|numeric)$/.test(el.getAttribute('inputmode') || '')
  }
  var RE_NUM = /^[^\dA-Za-zÀ-ú]*(?:R\$|US\$)?\s*[\d.,]+\s*%?$/
  var inverter = function (v) { return typeof v === 'string' && RE_NUM.test(v) ? trocar(v) : v }
  Object.defineProperty(HTMLInputElement.prototype, 'value', {
    configurable: true,
    enumerable: desc.enumerable,
    get: function () {
      var v = desc.get.call(this)
      if (!ehNumerico(this)) return v
      if (!pronto.has(this) && v === this.defaultValue) return v // valor inicial do HTML, ainda em português
      return inverter(v)
    },
    set: function (v) {
      if (ehNumerico(this)) { pronto.add(this); v = inverter(v == null ? '' : String(v)) }
      desc.set.call(this, v)
    },
  })
  function campo(el) {
    if (!ehNumerico(el) || pronto.has(el)) return
    var v = desc.get.call(el)
    if (v !== el.defaultValue && v !== '') { pronto.add(el); return }
    pronto.add(el)
    if (v) desc.set.call(el, inverter(v))
  }
  document.addEventListener('input', function (e) { if (e.target instanceof HTMLInputElement) pronto.add(e.target) }, true)
  document.addEventListener('focusin', function (e) { if (e.target instanceof HTMLInputElement) campo(e.target) }, true)
  document.addEventListener('reset', function (e) {
    var f = e.target
    setTimeout(function () { Array.prototype.forEach.call(f.elements || [], function (el) { if (el instanceof HTMLInputElement) { pronto.delete(el); campo(el) } }) }, 0)
  }, true)

  // --------------------------------- links ---------------------------------------
  function link(a) {
    var h = a.getAttribute('href')
    if (!h) return
    var m = /^https?:\/\/(?:www\.)?dexterityit\.com\.br(\/(?!en(?:\/|$)|web\/|blog)[^]*)?$/.exec(h)
    if (m) { a.setAttribute('href', 'https://www.dexterityit.com.br/en' + (m[1] && m[1] !== '/' ? m[1] : '')); return }
    if (RAIZ || /^(https?:|mailto:|tel:|#|javascript:|data:|blob:)/i.test(h) || /[?&]lang=/.test(h)) return
    var p = h.split('#')
    a.setAttribute('href', p[0] + (p[0].indexOf('?') >= 0 ? '&' : '?') + 'lang=en' + (p[1] !== undefined ? '#' + p[1] : ''))
  }

  // navegação interna (telas com endereço próprio) mantém ?lang=en
  ;['pushState', 'replaceState'].forEach(function (f) {
    var o = history[f]
    history[f] = function (st, tt, url) {
      try {
        if (url != null && !RAIZ) {
          var u = new URL(url, location.href)
          if (u.origin === location.origin && !u.searchParams.has('lang')) { u.searchParams.set('lang', 'en'); url = u.pathname + u.search + u.hash }
        }
      } catch (e) { /* endereço fora do padrão: segue como veio */ }
      return o.call(history, st, tt, url)
    }
  })

  // ------------------------------- árvore da página -------------------------------
  var saida = new WeakMap()
  var FORA = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1 }
  function texto(n) {
    var p = n.parentNode
    if (!p || FORA[p.nodeName] || (p.closest && p.closest('[translate="no"]'))) return
    var v = n.data
    if (!v || saida.get(n) === v || !/[A-Za-zÀ-ú\d]/.test(v)) return
    var r = traduzir(v, v.indexOf('\n') > 0 && /^pre/.test(getComputedStyle(p).whiteSpace))
    saida.set(n, r)
    if (r !== v) n.data = r
  }
  var saidaAttr = new WeakMap()
  function atributo(el, nome) {
    var v = el.getAttribute(nome)
    if (!v) return
    var g = saidaAttr.get(el)
    if (!g) saidaAttr.set(el, (g = {}))
    if (g[nome] === v) return
    var r = traduzir(v, true)
    g[nome] = r
    if (r !== v) el.setAttribute(nome, r)
  }
  function elemento(el) {
    for (var i = 0; i < ATRIBUTOS.length; i++) if (el.hasAttribute(ATRIBUTOS[i])) atributo(el, ATRIBUTOS[i])
    if (el.nodeName === 'INPUT') campo(el)
    if (el.nodeName === 'A') link(el)
  }
  function arvore(raiz) {
    if (raiz.nodeType === 3) return texto(raiz)
    if (raiz.nodeType !== 1 || FORA[raiz.nodeName] === 1 && raiz.nodeName !== 'TEXTAREA') return
    elemento(raiz)
    var w = document.createTreeWalker(raiz, 5)
    var n
    while ((n = w.nextNode())) n.nodeType === 3 ? texto(n) : elemento(n)
  }
  function alvo() { return (RAIZ && document.querySelector(RAIZ)) || document.documentElement }
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i]
      if (m.type === 'characterData') texto(m.target)
      else if (m.type === 'attributes') m.attributeName === 'href' ? m.target.nodeName === 'A' && link(m.target) : atributo(m.target, m.attributeName)
      else for (var j = 0; j < m.addedNodes.length; j++) arvore(m.addedNodes[j])
    }
  }).observe(alvo(), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS.concat('href') })

  ;['alert', 'confirm', 'prompt'].forEach(function (f) {
    var o = window[f]
    window[f] = function (m, x) { return o.call(window, String(m).split('\n').map(traduzir).join('\n'), x) }
  })

  window.DXT_I18N = {
    /** Traduz o que já está na tela (quando o arquivo é carregado depois da página). */
    iniciar: function () { arvore(alvo()) },
    t: t,
    faltam: faltam,
    carregar: function (dic) {
      Object.keys(dic).forEach(function (pt) {
        var k = norm(pt)
        if (k.indexOf('{}') < 0) { exatas.set(k, dic[pt]); return }
        var ps = k.split('{}')
        padroes.push({
          ini: ps[0],
          peso: ps.join('').length,
          curta: ps.join('').replace(/[^A-Za-zÀ-ú]/g, '').length < 4,
          en: dic[pt],
          re: new RegExp('^' + ps.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }).join('([\\s\\S]*?)') + '$'),
        })
      })
      padroes.sort(function (a, b) { return b.peso - a.peso })
      cache.clear()
      if (RAIZ) arvore(alvo())
    },
  }
  document.documentElement.lang = 'en'
})()

// Dicionário português → inglês desta ferramenta.
if (window.DXT_I18N) window.DXT_I18N.carregar({
  "% a.a. Fonte": "% p.a. Source",
  "% a.a. efetiva": "% p.a. effective",
  "% a.a. · vencimento": "% p.a. · maturity",
  "% fixo sobre o VN": "fixed % of nominal value",
  "% fixo sobre o saldo": "fixed % of the balance",
  "a.a.": "p.a.",
  "a.m.": "p.m.",
  "a.d.": "p.d.",
  "% a.a.": "% p.a.",
  "% a.m.": "% p.m.",
  "% a.d.": "% per day",
  "{} a.a.": "{} p.a.",
  "{} a.m.": "{} p.m.",
  "{} a.d.": "{} per day",
  "{}% a.a.": "{}% p.a.",
  "{}% a.m.": "{}% p.m.",
  "{}% a.a. efetiva": "{}% p.a. effective",
  "0,00 (primeiro MtM)": "0.00 (first MtM)",
  "{} (primeiro MtM)": "{} (first MtM)",
  "1 ano": "1 year",
  "1 mês": "1 month",
  "{} ano": "{} year",
  "{} anos": "{} years",
  "{} mês": "{} month",
  "{} meses": "{} months",
  "{} dia": "{} day",
  "{} dias": "{} days",
  "{} pregões": "{} sessions",
  "1. Reconhecimento inicial": "1. Initial recognition",
  "1.1.1.01 Bancos conta movimento": "1.1.1.01 Cash at banks",
  "1.1.5.01 Instrumentos financeiros derivativos — ativo": "1.1.5.01 Derivative financial instruments: assets",
  "2.1.5.01 Instrumentos financeiros derivativos — passivo": "2.1.5.01 Derivative financial instruments: liabilities",
  "1º vencimento": "1st maturity",
  "34 toneladas": "34 tonnes",
  "A cada 45 dias (Copom)": "Every 45 days (Copom)",
  "A consulta falhou (HTTP {})": "The query failed (HTTP {})",
  "A fixar": "To fix",
  "Ajuste B3": "B3 settlement",
  "Anterior: {}": "Previous: {}",
  "Atualizado às {}": "Updated at {}",
  "Atualizado em {}": "Updated on {}",
  "Black-76 sobre o forward": "Black-76 on the forward",
  "CDI atualizado": "CDI updated",
  "CDI usado": "CDI used",
  "CDI · fator informado": "CDI · factor provided",
  "IPCA · fator informado": "IPCA · factor provided",
  "CSV gerado": "CSV generated",
  "xlsx gerado": "xlsx generated",
  "Bezerro — MS": "Calves: MS",
  "Bezerro — SP": "Calves: SP",
  "Soja — PR": "Soybean: PR",
  "Trigo — PR": "Wheat: PR",
  "Trigo — RS": "Wheat: RS",
  "Anidro — {}": "Anhydrous: {}",
  "Hidratado — {}": "Hydrous: {}",
  "Cobre — 25.000 lb": "Copper: 25,000 lb",
  "Cupom cambial OC1": "OC1 FX coupon",
  "DI x IGP-M": "DI x IGP-M",
  "Derivativo e item protegido contra o resultado (6.5.8)": "Derivative and hedged item through profit or loss (6.5.8)",
  "Efetiva a.a. base 252": "Effective p.a., 252 basis",
  "Efetiva a.a. equivalente": "Equivalent effective p.a.",
  "Fator pelo Caderno B3": "Factor under B3's Handbook",
  "Fluxo (R$)": "Cash flow (R$)",
  "Futuro B3": "B3 futures",
  "IPCA + cupom (% a.a., base 252)": "IPCA + coupon (% p.a., 252 basis)",
  "IPCA mensal": "Monthly IPCA",
  "IPCA mensal · IBGE": "Monthly IPCA · IBGE",
  "IPCA realizado": "Realised IPCA",
  "CDI realizado": "Realised CDI",
  "IPCA+ c/ juros": "IPCA+ with coupons",
  "IGP-M+ c/ juros": "IGP-M+ with coupons",
  "IBGE · SIDRA tabela {}": "IBGE · SIDRA table {}",
  "SIDRA tabela {}": "SIDRA table {}",
  "Juros (R$)": "Interest (R$)",
  "Juros • EUA (NY Fed)": "Interest • US (NY Fed)",
  "Taxas de juros • EUA (NY Fed)": "Interest rates • US (NY Fed)",
  "LME 3 meses": "LME 3 months",
  "MtM anterior": "Previous MtM",
  "O Banco Central respondeu {}": "The Central Bank responded {}",
  "Ouro — fechamento PTAX": "Gold: PTAX closing",
  "PIB": "GDP",
  "PIB / Atividade": "GDP / Activity",
  "PIB per capita": "GDP per capita",
  "PIB trim. – PIB dessazonalizado": "Quarterly GDP: seasonally adjusted GDP",
  "PIB trim. – Transportes, armazenagem e correio": "Quarterly GDP: Transport, storage and mail",
  "PIB – Mensal (estimativa BCB, correntes)": "GDP: Monthly (BCB estimate, current)",
  "SELIC – Meta definida pelo Copom": "SELIC: Target set by Copom",
  "CDI – Anualizado (base 252)": "CDI: Annualised (252 basis)",
  "TLP-IPCA – BNDES (moeda 236)": "TLP-IPCA: BNDES (currency 236)",
  "SOFRAI – SOFR Average 180 dias": "SOFRAI: SOFR Average 180 days",
  "SOFRAI – SOFR Average 30 dias": "SOFRAI: SOFR Average 30 days",
  "SOFRAI – SOFR Average 90 dias": "SOFRAI: SOFR Average 90 days",
  "Desemprego (PNAD Contínua)": "Unemployment (Continuous PNAD)",
  "PTAX inicial": "Initial PTAX",
  "PTAX venda": "PTAX offer",
  "PU compra": "Bid PU",
  "PU venda": "Offer PU",
  "PU compra (R$)": "Bid PU (R$)",
  "PU venda (R$)": "Offer PU (R$)",
  "PU base (R$)": "Base PU (R$)",
  "R$/saca": "R$/bag",
  "US$/saca": "US$/bag",
  "saca": "bag",
  "Recebe × paga": "Receives × pays",
  "SAC (parcelas iguais)": "SAC (equal instalments)",
  "Saldo (R$)": "Balance (R$)",
  "Spread contra o 1º vencimento": "Spread against the 1st maturity",
  "Spread contra o 1º vencimento (%)": "Spread against the 1st maturity (%)",
  "Taxas Referenciais B3": "B3 Reference Rates",
  "Tesouro Renda+ Aposentadoria Extra": "Tesouro Renda+ Aposentadoria Extra",
  "VP ativa (R$)": "Receive PV (R$)",
  "VP passiva (R$)": "Pay PV (R$)",
  "a B3 respondeu HTTP {}": "B3 returned HTTP {}",
  "a consulta demorou demais": "the query took too long",
  "a consulta respondeu HTTP {}": "the query returned HTTP {}",
  "a empresa": "the company",
  "a receber + a pagar": "receivable + payable",
  "a termo": "forward",
  "a.a., curva {}": "p.a., curve {}",
  "abaixo": "below",
  "acima": "above",
  "aberta": "open",
  "abertura": "opening",
  "acumulado": "accumulated",
  "adicionado": "added",
  "ajuste": "settlement",
  "ajuste B3": "B3 settlement",
  "alta": "up",
  "baixa": "down",
  "Alta": "Up",
  "antecipado": "brought forward",
  "aplicado": "applied",
  "anterior": "previous",
  "arredondado": "rounded",
  "truncado": "truncated",
  "ativa": "asset",
  "passiva": "liability",
  "ativo": "asset",
  "passivo": "liability",
  "atividade": "activity",
  "atual": "current",
  "atualizar": "refresh",
  "baixado": "downloaded",
  "baixada": "downloaded",
  "boletim": "bulletin",
  "boletins": "bulletins",
  "buscando…": "fetching…",
  "calculado": "calculated",
  "calculada": "calculated",
  "carregando": "loading",
  "carregando…": "loading…",
  "consultando…": "querying…",
  "campos destacados": "highlighted fields",
  "o campo destacado": "the highlighted field",
  "chumbo": "lead",
  "cobre": "copper",
  "estanho": "tin",
  "zinco": "zinc",
  "níquel": "nickel",
  "prata": "silver",
  "ouro": "gold",
  "platina": "platinum",
  "alumínio": "aluminium",
  "colar": "paste",
  "comparar": "compare",
  "compra": "buys",
  "Compra": "Bid",
  "comprada": "long",
  "comprado": "long",
  "comprar": "buy",
  "vender": "sell",
  "vende": "sells",
  "vendida": "short",
  "vendido": "short",
  "Vendida": "Short",
  "Comprada": "Long",
  "contra": "against",
  "contraparte": "counterparty",
  "contrato": "contract",
  "contratos": "contracts",
  "cupom": "coupon",
  "cupom linear {}": "linear coupon {}",
  "curva": "curve",
  "curva B3": "B3 curve",
  "curva {}": "curve {}",
  "delta a termo": "forward delta",
  "dentro": "in",
  "fora": "out",
  "depois": "after",
  "desde {}": "since {}",
  "desde": "since",
  "destino": "target",
  "origem": "source",
  "destino, base {}": "target, {} basis",
  "origem, base {}": "source, {} basis",
  "dia": "day",
  "diária": "daily",
  "diário": "daily",
  "dias": "days",
  "dias corridos": "calendar days",
  "dias úteis": "business days",
  "digitar": "type in",
  "devedora": "debit balance",
  "credora": "credit balance",
  "efetiva": "effective",
  "nominal": "nominal",
  "empresa": "company code",
  "entre": "between",
  "equivale a {}": "is equivalent to {}",
  "equivalente a {}": "equivalent to {}",
  "erro": "error",
  "etanol": "ethanol",
  "evento": "event",
  "fator": "factor",
  "falhou": "failed",
  "feriado": "holiday",
  "feriado nacional": "national holiday",
  "sábado": "Saturday",
  "domingo": "Sunday",
  "segunda-feira": "Monday",
  "quarta-feira": "Wednesday",
  "quinta-feira": "Thursday",
  "sexta-feira": "Friday",
  "terça-feira": "Tuesday",
  "janeiro": "January",
  "fevereiro": "February",
  "março": "March",
  "abril": "April",
  "maio": "May",
  "junho": "June",
  "julho": "July",
  "agosto": "August",
  "setembro": "September",
  "outubro": "October",
  "novembro": "November",
  "dezembro": "December",
  "jan": "Jan",
  "fev": "Feb",
  "mar": "Mar",
  "abr": "Apr",
  "mai": "May",
  "jun": "Jun",
  "jul": "Jul",
  "ago": "Aug",
  "set": "Sep",
  "out": "Oct",
  "nov": "Nov",
  "dez": "Dec",
  "fim": "end",
  "fluxo": "cash flow",
  "fluxos": "cash flows",
  "fonte": "source",
  "Fonte": "Source",
  "Fonte:": "Source:",
  "fonte: {}": "source: {}",
  "fonte: BCB (PTAX)": "source: BCB (PTAX)",
  "futuro": "futures",
  "futuros": "futures",
  "gama": "gamma",
  "ganho": "gain",
  "perda": "loss",
  "gregas": "Greeks",
  "grama": "gram",
  "quilograma": "kilogram",
  "tonelada": "tonne",
  "toneladas": "tonnes",
  "tonelada curta": "short ton",
  "t curta": "short t",
  "libra-peso": "pound",
  "litros": "litres",
  "guardado": "saved",
  "hoje": "today",
  "hora": "time",
  "informado": "provided",
  "informar": "provide",
  "informar fator": "provide factor",
  "item vazio": "empty item",
  "juros": "interest",
  "juros {}": "interest {}",
  "linha": "row",
  "linhas": "rows",
  "linha vazia": "empty line",
  "liquidado": "settled",
  "lista": "list",
  "memória": "workings",
  "menor": "lower",
  "maior": "higher",
  "mensal": "monthly",
  "trimestral": "quarterly",
  "semestral": "semi-annual",
  "anual": "annual",
  "bimestral": "every two months",
  "quadrimestral": "every four months",
  "meses": "months",
  "mês": "month",
  "ano": "year",
  "anos": "years",
  "semana": "week",
  "milho": "corn",
  "soja": "soybean",
  "café": "coffee",
  "boi gordo": "live cattle",
  "moeda": "currency",
  "moedas": "currencies",
  "moeda desconhecida": "unknown currency",
  "nenhum": "none",
  "nenhuma": "none",
  "nota": "note",
  "opcional": "optional",
  "paga": "pays",
  "pagaria": "would pay",
  "pago": "paid",
  "recebido": "received",
  "receberia": "would receive",
  "recebe": "receives",
  "Recebe": "Receives",
  "Paga": "Pays",
  "para": "to",
  "de": "of",
  "até": "to",
  "em": "on",
  "e": "and",
  "ou": "or",
  "por": "per",
  "parcela efetiva → OCI (PL)": "effective portion → OCI (equity)",
  "parcela inefetiva → resultado": "ineffective portion → profit or loss",
  "resultado": "profit or loss",
  "Resultado": "Result",
  "resultado financeiro": "financial result",
  "parcial": "partial",
  "paridade": "parity",
  "percentual": "percentage",
  "período": "period",
  "personalizado": "custom",
  "ponta": "leg",
  "ponta vazia": "empty leg",
  "pontos (0–200)": "points (0–200)",
  "posição": "position",
  "prazo": "tenor",
  "preço": "price",
  "projetado": "projected",
  "projetado (digitado)": "projected (typed in)",
  "quantidade": "quantity",
  "remover": "remove",
  "repete o primeiro": "repeats the first one",
  "sigla": "code",
  "sobre o saldo corrigido": "on the adjusted balance",
  "taxa": "rate",
  "taxas": "rates",
  "tempo": "time",
  "tipo": "type",
  "titular": "holder",
  "todos": "all",
  "todos 1:1": "all 1:1",
  "trimestre": "quarter",
  "trimestres": "quarters",
  "tudo": "everything",
  "tudo fixado": "all fixed",
  "nada fixado": "nothing fixed",
  "nos futuros, soma-se a base": "for futures, the basis is added",
  "unidade": "unit",
  "usar": "use",
  "vale o par": "is worth par",
  "valor": "value",
  "valores": "values",
  "varejo": "retail",
  "vencida": "matured",
  "vencido": "matured",
  "vencimento": "maturity",
  "Vencimento": "Maturity",
  "vencimentos": "maturities",
  "venda": "offer",
  "venda R$ {}": "offer R$ {}",
  "vigente": "outstanding",
  "à vista": "spot",
  "À vista": "Spot",
  "à contraparte": "to the counterparty",
  "à contraparte, baixando o passivo": "to the counterparty, derecognising the liability",
  "− anterior {}": "− previous {}",
  "ª casa": "th decimal place",
  "mil pessoas": "thousand people",
  "Bruto = {}": "Gross = {}",
  "MtM = Bruto · DF": "MtM = Gross · DF",
  "o cupom cambial": "the FX coupon",
  "o fator": "the factor",
  "quis dizer {}?": "did you mean {}?",
  "inteiro positivo": "positive integer",
  "Nº": "No.",
  "Sim": "Yes",
  "Não": "No",
  "Página {} de {}": "Page {} of {}",
  "Soluções": "Solutions",
  "Contato": "Contact",
  "Sobre nós": "About us",
  "Empresa": "Company",
  "Siga-nos": "Follow us",
  "Integridade": "Integrity",
  "Cultura": "Culture",
  "Vagas": "Careers",
  "Área do cliente": "Client area",
  "Início": "Start",
  "Sobre": "About",
  "Ver no mapa": "See on the map",
  "Consultoria SAP especializada em Tesouraria e Risco.": "SAP consultancy specialised in Treasury and Risk.",
  "Banco Central do Brasil": "Central Bank of Brazil",
  "Banco Central": "Central Bank",
  "Membro do": "Member of the",
  ". Datas em DD/MM/AAAA; a primeira linha pode ser o cabeçalho. Os NDFs vão para a sua lista, já com o MtM da data.": ". The first line may be the header. The NDFs go to your list, already with the MtM for the date.",
  "Primeiro ajuste a valor justo em {} (MtM {}): {} de {}.": "First fair value adjustment on {} (MtM {}): {} of {}.",
  "Primeiro ajuste a valor justo em {} (MtM {}, vs. valor justo inicial, o prêmio, de {}): {} de {}.": "First fair value adjustment on {} (MtM {}, vs. initial fair value, the premium, of {}): {} of {}.",
  "Variação do valor justo em {}: MtM {} − anterior {} = {} de {}.": "Change in fair value on {}: MtM {} − previous {} = {} of {}.",
  "Data de liquidação": "Settlement date",
  "Baixar .xlsx": "Download .xlsx",
  "Zerar": "Reset",
  "Limpar": "Clear",
  "Ver mais": "See more",
  "Ver menos": "See less",
  "D.C. Decorridos": "Elapsed CD",
  "D.U. Decorridos": "Elapsed BD",
  "CDI Efetivo (a.a.)": "Effective CDI (p.a.)",
  "181 a 360 dias": "181 to 360 days",
  "361 a 720 dias": "361 to 720 days",
  "{} casas decimais": "{} decimal places",
  "03 / Tesouraria · Fechamento": "03 / Treasury · Closing",
  "2. Resgate Parcial": "2. Partial Redemption",
  "15% (longo prazo)": "15% (long term)",
  "20% (curto prazo)": "20% (short term)",
  "2. Resgate – IOF: D: IOF / C: Banco": "2. Redemption, IOF: D: IOF / C: Bank",
  "2. Resgate – IRRF: D: IRRF a Recuperar / C: Banco": "2. Redemption, withholding tax: D: Withholding Tax Recoverable / C: Bank",
  "D: Banco / C: Receita Financeira Juros — rendimentos auferidos ({})": "D: Bank / C: Interest Income, income earned ({})",
  "D: IOF / C: Banco — IOF retido ({})": "D: IOF / C: Bank, IOF withheld ({})",
  "D: IRRF a Recuperar / C: Banco — IRRF retido ({})": "D: Withholding Tax Recoverable / C: Bank, tax withheld ({})",
  "D: Prov. IRRF Aplic. Financeira (AC) / C: Prov. Aplic. Financeira (AC) — {}": "D: Withholding Tax Accrual (CA) / C: Accrued Investment Income (CA), {}",
  "D: Prov. Aplic. Financeira (AC) / C: Prov. IRRF Aplic. Financeira (AC) — {}": "D: Accrued Investment Income (CA) / C: Withholding Tax Accrual (CA), {}",
  "IRRF a Recuperar": "Withholding Tax Recoverable",
  "Prov. IRRF Aplic. Financeira (AC)": "Withholding Tax Accrual (CA)",
  "BALANCEADA": "BALANCED",
  "Equivalente mensal (% a.m.)": "Monthly equivalent (% p.m.)",
  "Equivalente anual (% a.a.)": "Annual equivalent (% p.a.)",
  "Impostos (IOF + IR)": "Taxes (IOF + income tax)",
  "Erro 404": "Error 404",
  "Contrato «{}": "Contract \"{}",
  "Dias corridos / 360": "Calendar days / 360",
  "Dias corridos / 365": "Calendar days / 365",
  "IPCA 12 meses": "12-month IPCA",
  "Informe a SOFR considerada (% a.a.), ex.: 4,30": "Enter the SOFR to consider (% p.a.), e.g. 4.30",
  "SOFR considerada": "SOFR considered",
  "SOFR considerada maior": "Higher SOFR considered",
  "SOFR · carregando…": "SOFR · loading…",
  "Somado à SOFR": "Added to SOFR",
  "TJLP (definida a cada trimestre pelo CMN) e spread pela {}": "TJLP (set every quarter by the CMN) and spread by the {}",
  "Vazio: usamos o nome sugerido": "Blank: we use the suggested name",
  "Parcelas iguais (juros + principal)": "Equal instalments (interest + principal)",
  "CDI + spread, parcelas mensais": "CDI + spread, monthly instalments",
  "a termo (% a.a.)": "forward (% p.a.)",
  "a.a. maior": "p.a. higher",
  "a.a. maior sobre a SOFR": "p.a. higher over SOFR",
  "a.a. maior sobre o indexador": "p.a. higher over the index",
  "aguardando": "waiting",
  "aguardando fechamento": "waiting for closing",
  "calculando…": "calculating…",
  "contrato cadastrado": "registered contract",
  "contratos cadastrados": "registered contracts",
  "contratos importados": "imported contracts",
  "contrato importado": "imported contract",
  "contratos · benchmark": "contracts · benchmark",
  "corridos": "calendar",
  "úteis": "business",
  "curva desatualizada": "outdated curve",
  "custa": "costs",
  "custo inicial": "upfront cost",
  "custos iniciais": "upfront costs",
  "desatualizada": "outdated",
  "desatualizado": "outdated",
  "despesas iniciais": "upfront expenses",
  "datas": "dates",
  "custos": "costs",
  "dólar": "dollar",
  "dólares": "dollars",
  "reais": "reais",
  "dias futuros": "future days",
  "com": "with",
  "arquivo": "file",
  "atualizada": "updated",
  "atualizando": "updating",
  "app Curvas": "Curves app",
  "agente financeiro": "financial agent",
  "B3 (Taxas Referenciais)": "B3 (Reference Rates)",
  "Garantia (% a.a.)": "Guarantee (% p.a.)",
  "Impostos": "Taxes",
  "MtM = VP(ponta ativa) − VP(ponta passiva)": "MtM = PV(receive leg) − PV(pay leg)",
  "{} fluxos ({} futuros)": "{} cash flows ({} future)",
  "du = {} (T = {} anos) · F = {} ({})": "bd = {} (T = {} years) · F = {} ({})",
  "{} · {} = {} · resultado vs. prêmio pago/recebido: {}": "{} · {} = {} · result vs. premium paid/received: {}",
  "Primeiro ajuste a valor justo em {} (MtM {} vs. valor justo inicial, o prêmio, de {}): {} de {}.": "First fair value adjustment on {} (MtM {} vs. initial fair value, the premium, of {}): {} of {}.",
  "A posição acumula": "The position has accumulated",
  "em relação ao prêmio de {} pago na contratação ({}).": "against the premium of {} paid at inception ({}).",
  "em relação ao prêmio de {} recebido na contratação ({}).": "against the premium of {} received at inception ({}).",
  "em relação ao prêmio de {} {} na contratação ({} {}).": "against the premium of {} {} at inception ({} {}).",
  "Quem comprou a opção tem um direito (ativo) que vale o prêmio de mercado; quem vendeu tem uma obrigação (passivo).": "The option buyer holds a right (asset) worth the market premium; the seller holds an obligation (liability).",
  "Quem comprou a opção tem um direito (ativo) que vale o prêmio de mercado; quem vendeu tem uma obrigação (passivo). Na posição vendida o valor entra com sinal negativo.": "The option buyer holds a right (asset) worth the market premium; the seller holds an obligation (liability). In a short position the amount carries a negative sign.",
  ": forward {} acima do strike {}.": ": forward {} above the strike {}.",
  ": forward {} abaixo do strike {}.": ": forward {} below the strike {}.",
  ": forward {} igual ao strike {}.": ": forward {} equal to the strike {}.",
  "Call USD — proteção de importação (exemplo)": "USD call: import protection (example)",
  "Lançamentos — {}": "Entries: {}",
  "editar": "edit",
  "duplicar": "duplicate",
  "excluir": "delete",
  "(ativa)": "(asset)",
  "(passiva)": "(liability)",
  ". Pontas como": ". Legs such as",
  "dólar + 5": "dólar + 5",
  "ANBIMA, projeção vigente em {}": "ANBIMA, projection in force on {}",
  "{} (IBGE + projeção de {} ({}% no mês — {})).": "{} (IBGE + projection for {} ({}% in the month, {})).",
  "{} compra {}": "{} buys {}",
  "Juro prefixado em reais: traz a valor presente qualquer valor em R$ e projeta o CDI.": "Fixed BRL interest rate: it brings any R$ amount to present value and projects the CDI.",
  ": Juro prefixado em reais: traz a valor presente qualquer valor em R$ e projeta o CDI.": ": Fixed BRL interest rate. It brings any R$ amount to present value and projects the CDI.",
  "Use esta curva para marcar": "Use this curve to mark",
  "Marcar": "Mark",
  "um NDF": "an NDF",
  "um swap": "a swap",
  "uma opção": "an option",
  "Pela curva {} da B3 de {}, {} até {} ({} dias úteis) é de": "By B3's {} curve for {}, {} to {} ({} business days) is",
  "Pela curva {} da B3 de {}, {} para {} ({} dias úteis) é de": "By B3's {} curve for {}, {} for {} ({} business days) is",
  "Pela curva {} colada à mão para {}, {} até {} ({} dias úteis) é de": "By the {} curve pasted by hand for {}, {} to {} ({} business days) is",
  ", na base 252 dias úteis. {}": ", on the 252 business-day basis. {}",
  ", na convenção linear 360 dias corridos. {}": ", on the linear 360 calendar-day convention. {}",
  "É a taxa que traz a valor presente um valor em reais com vencimento nessa data.": "It is the rate that brings a BRL amount maturing on that date to present value.",
  "{} O vencimento {} está a {} dias corridos e {} dias úteis da data da curva e cai exatamente no vértice de {} dias corridos: vale o valor publicado pela B3.": "{} The maturity {} is {} calendar days and {} business days from the curve date and falls exactly on the {} calendar-day point: the value published by B3 applies.",
  "Taxa {}": "Rate {}",
  "Preço {}": "Price {}",
  "B3 — Taxas Referenciais": "B3: Reference Rates",
  "{} · carregada em {}": "{} · loaded on {}",
  "Período padrão: {}": "Standard period: {}",
  "t = {} (origem) · t' = {} (destino)": "t = {} (source) · t' = {} (target)",
  "{}% {} {} (base {}) equivale a {}% {} {} (base {})": "{}% {} {} ({} basis) is equivalent to {}% {} {} ({} basis)",
  "{}% {} {} (base {}) equivale a {}% {} {} (base {}).": "{}% {} {} ({} basis) is equivalent to {}% {} {} ({} basis).",
  "{} efetiva (base {})": "{} effective ({} basis)",
  "{} nominal (base {})": "{} nominal ({} basis)",
  "a.a. efetiva": "p.a. effective",
  "a.m. efetiva": "p.m. effective",
  "a.d. efetiva": "per day effective",
  "a.a. nominal": "p.a. nominal",
  "a.m. nominal": "p.m. nominal",
  "a.d. nominal": "per day nominal",
  "i' = {}% {} ({})": "i' = {}% {} ({})",
  "base {}": "{} basis",
  "{} mil": "{} thousand",
  ". Uma linha por período carregado na tela.": ". One row per period loaded on screen.",
  "Unidade Monetária BNDES — cesta de moedas ({})": "BNDES Monetary Unit: basket of currencies ({})",
  "Taxa de Juros de Longo Prazo ({})": "Long-Term Interest Rate ({})",
  "TLP — taxa pré-fixada ({})": "TLP: fixed rate ({})",
  "TLP-IPCA — IPCA do mês usado na TLP ({})": "TLP-IPCA: IPCA of the month used in TLP ({})",
  "{} ({}) · {} a {} · fonte: BNDES · arquivo de {}": "{} ({}) · {} to {} · source: BNDES · file of {}",
  "{} a {}": "{} to {}",
  "Tipo A": "Type A",
  "Tipo B": "Type B",
  ". O período exportado respeita o filtro De/Até da tela.": ". The exported period follows the From/To filter on screen.",
  "A cada 45 dias": "Every 45 days",
  "contra {}": "against {}",
  "{} · B3 · Boletim Diário do Mercado": "{} · B3 · Daily Market Bulletin",
  "Pregão de {} · B3 · Boletim Diário do Mercado": "Session of {} · B3 · Daily Market Bulletin",
  "Preço de ajuste de cada vencimento em {}; no eixo, o mês do código do contrato. Linha tracejada: pregão de {}. Ponto âmbar: {} · {}.": "Settlement price of each maturity in {}; the axis shows the month of the contract code. Dashed line: session of {}. Amber dot: {} · {}.",
  "{} · dólar {}": "{} · dollar {}",
  "EXEMPLO FICTÍCIO": "FICTIONAL EXAMPLE",
  "{} a mercado: na média, seus preços travados estão {} do mercado de hoje. {} {}": "{} marked to market: on average, your locked-in prices are {} today's market. {} {}",
  "{} a mercado: na média, seus preços travados estão {} do mercado de hoje. O resultado dos futuros tende a ser compensado pelo preço do produto que eles protegem. Na fixação a termo, o preço já está definido: o MtM mostra a diferença para o mercado.": "{} marked to market: on average, your locked-in prices are {} today's market. The futures result tends to be offset by the price of the product they protect. In a forward fixing, the price is already set: the MtM shows the difference to the market.",
  "{} a mercado: na média, seus preços travados estão {} do mercado de hoje. O resultado dos futuros tende a ser compensado pelo preço do produto que eles protegem.": "{} marked to market: on average, your locked-in prices are {} today's market. The futures result tends to be offset by the price of the product they protect.",
  "{} contratos + {} sc": "{} contracts + {} sc",
  "{} contratos": "{} contracts",
  "Fixado {}": "Fixed {}",
  "A fixar {}": "To fix {}",
  "Futuro B3 {}": "B3 futures {}",
  "A termo {}": "Forward {}",
  "Futuro B3 {}: {}": "B3 futures {}: {}",
  "A termo {}: {}": "Forward {}: {}",
  "Volume fixado: {}": "Fixed volume: {}",
  "Preço médio total: valor já fixado mais {} {} a {} ({}, ajuste B3), dividido pelo volume total.": "Total average price: amount already fixed plus {} {} at {} ({}, B3 settlement), divided by the total volume.",
  "Conversão pelo dólar de {}, publicado pela B3 para {}.": "Converted at the dollar rate of {}, published by B3 for {}.",
  "Preços de ajuste: B3, Boletim Diário do Mercado, pregão de {}. Seus números não saem do seu navegador.": "Settlement prices: B3, Daily Market Bulletin, session of {}. Your figures do not leave your browser.",
  ". Cada preço traz a data do seu próprio pregão.": ". Each price shows the date of its own session.",
  "Preço à vista indicativo (não é referência de bolsa) · fonte: gold-api.com · minutos": "Indicative spot price (not an exchange reference) · source: gold-api.com · minutes",
  "US$/t curta": "US$/short t",
  ". Clique no metal para ver as praças lado a lado, a curva e o histórico.": ". Click the metal to see the exchanges side by side, the curve and the history.",
  "Spread sobre a {}": "Spread over {}",
  "Spread sobre o {}": "Spread over {}",
  "Você digita a {} considerada, constante no prazo.": "You type in the {} to consider, constant over the term.",
  "Você digita o {} considerado, constante no prazo.": "You type in the {} to consider, constant over the term.",
  "Curva de mercado · B3 de {}": "Market curve · B3 of {}",
  "Curva de mercado": "Market curve",
  ". Contratos com curva de mercado usam as curvas da B3 da seção seguinte; sem curva, a taxa do dia vale para o prazo todo.": ". Contracts with a market curve use the B3 curves in the next section; without a curve, today's rate applies to the whole term.",
  "Taxa a termo mensal da curva DI x pré (PRE) da B3 (flat forward 252, dias úteis ANBIMA)": "Monthly forward rate from B3's DI x fixed curve (PRE) (flat forward 252, ANBIMA business days)",
  "Taxa a termo mensal da curva {}": "Monthly forward rate from curve {}",
  "CDI a termo (% a.a.)": "Forward CDI (% p.a.)",
  "Selic a termo (% a.a.)": "Forward Selic (% p.a.)",
  "IPCA a termo (% a.a.)": "Forward IPCA (% p.a.)",
  "TLP a termo (% a.a.)": "Forward TLP (% p.a.)",
  ". Sem cabeçalho, a ordem é a da planilha modelo.": ". Without a header, the order is that of the template spreadsheet.",
  "Importar {} contratos": "Import {} contracts",
  "Importar {} contrato": "Import {} contract",
  "{} dias úteis com taxa DI real do Bacen ({} a {}). {} dia útil sem taxa divulgada usará a projeção de {}. {}": "{} business days with the actual Central Bank DI rate ({} to {}). {} business day with no published rate will use the projection of {}. {}",
  "{} dias úteis com taxa DI real do Bacen ({} a {}). {} dias úteis sem taxa divulgada usarão a projeção de {}. {}": "{} business days with the actual Central Bank DI rate ({} to {}). {} business days with no published rate will use the projection of {}. {}",
  "{} dias úteis com taxa DI real do Bacen ({} a {}).": "{} business days with the actual Central Bank DI rate ({} to {}).",
  "Dias a partir de {} sem taxa divulgada usarão a projeção de {} — o resultado será parcialmente estimado.": "Days from {} with no published rate will use the projection of {}: the result will be partly estimated.",
  "usaram": "used",
  "usou": "used",
  ". O resultado não é integralmente oficial.": ". The result is not entirely official.",
  "Fator acumulado CDI (100%)": "Accumulated CDI factor (100%)",
  "Fator acumulado ajustado ({}% CDI)": "Adjusted accumulated factor ({}% CDI)",
  "Fator acumulado ajustado (100% CDI)": "Adjusted accumulated factor (100% CDI)",
  "Derivativos Listados B3": "B3 Listed Derivatives",
  "fator {}": "factor {}",
  "{} (base {})": "{} ({} basis)",
  "CDB Liquidez": "CDB Liquidity",
  "Curvas B3": "B3 Curves",
  "Títulos Públicos": "Government Bonds",
  "Comparador de Financiamentos": "Loan Comparator",
  "Conversor de Taxas": "Rate Converter",
  "Calculadora CDB": "CDB Calculator",
  "Calculadora MTM": "MtM Calculator",
  "Calculadora MTM NDF": "NDF MtM Calculator",
  "Calculadora MTM Swap": "Swap MtM Calculator",
  "Calculadora MTM Opções": "Options MtM Calculator",
  "Vale a pena?": "Worth it?",
  "Indicadores Econômicos": "Economic Indicators",
  "Séries IBGE": "IBGE Series",
  "Moedas BNDES": "BNDES Currencies",
  "Commodities Agrícolas": "Agricultural Commodities",
  "Cotação de Metais": "Metal Quotes",
  "Cotação de Moedas": "Currency Quotes",
  "Fixação e MtM de Commodities": "Commodity Pricing and MtM",
  "Gestão de Lote": "Lot Management",
  "Todas as ferramentas": "All tools",
  "Tesouro Selic": "Tesouro Selic",
  "(vazio)": "(empty)",
  "Por US$": "Per US$",
  "Var. ajuste (%)": "Settlement chg. (%)",
  "{}, projeção vigente em {}": "{}, projection in force on {}",
  "projeção vigente em {}": "projection in force on {}",
  "Tipo de produto": "Product type",
  "Categoria de classe": "Class category",
  "Moeda da classe": "Class currency",
  "Referência de conta": "Account reference",
  "Código do instrumento": "Instrument code",
  "Mercado": "Market",
  "Moeda": "Currency",
  "Data do pregão": "Trading date",
  "Ajuste": "Settlement price",
  "Mercadoria": "Commodity",
  "Contratos em aberto": "Open interest",
  "Abertura": "Opening",
  "Mínimo": "Low",
  "Máximo": "High",
  "Médio": "Average",
  "Último": "Last",
  "Negócios": "Trades",
  "Ajuste anterior": "Previous settlement",
  "Status ajuste": "Settlement status",
  "Status ajuste ant.": "Prev. settlement status",
  "Cód. instrumento": "Instrument code",
  "O conteúdo baixado da B3 não é um ZIP válido.": "The content downloaded from B3 is not a valid ZIP.",
  "Nenhum XML encontrado no ZIP da B3. Conteúdo: {}": "No XML found in the B3 ZIP. Content: {}",
  "Falha ao parsear o XML retornado pela B3.": "Failed to parse the XML returned by B3.",
  "Data inválida. Use o formato AAAA-MM-DD.": "Invalid date. Use the format YYYY-MM-DD.",
  "Tipo de arquivo inválido. Use apenas letras e números (ex.: SPRD, PR).": "Invalid file type. Use only letters and numbers (e.g. SPRD, PR).",
  "Tempo esgotado ao baixar o arquivo da B3. Tente novamente em instantes.": "Timed out downloading the file from B3. Try again in a moment.",
  "Não foi possível conectar ao site da B3. Tente novamente em instantes.": "Could not connect to the B3 website. Try again in a moment.",
  "A B3 respondeu com status {} ao baixar {}. Verifique se a data é um dia útil e se o arquivo já foi publicado.": "B3 responded with status {} when downloading {}. Check that the date is a business day and that the file has been published.",
  "O arquivo {} não está disponível na B3. Verifique se a data é um dia útil e se o pregão já foi publicado (normalmente após o fechamento).": "File {} is not available at B3. Check that the date is a business day and that the trading session has been published (usually after the close).",
  "Escolha a data do pregão.": "Choose the trading date.",
  "Ocorreu um erro inesperado.": "An unexpected error occurred.",
  "Falha ao gerar a planilha FW17:": "Failed to generate the FW17 spreadsheet:",
  "Não foi possível gerar a planilha. Tente novamente.": "Could not generate the spreadsheet. Try again.",
  "Dexterity IT Solutions — ir para o site": "Dexterity IT Solutions: go to the website",
  "Cotações de Derivativos — B3": "Derivatives Quotes: B3",
  "Dados de Mercado": "Market Data",
  "Ajustes e cotações dos contratos futuros, direto dos arquivos oficiais da": "Settlement prices and quotes for futures contracts, straight from the official files of B3's",
  "Pesquisa por Pregão": "Trading Session Search",
  "da B3.": ".",
  "Arquivo": "File",
  "SPRD — Derivativos (ajustes do pregão)": "SPRD: Derivatives (session settlement prices)",
  "PR — Price Report completo (arquivo grande)": "PR: Full Price Report (large file)",
  "Prefixos de ticker (vazio = todas as cotações)": "Ticker prefixes (blank = all quotes)",
  "Consultando…": "Querying…",
  "Buscar cotações": "Get quotes",
  "Atalhos de prefixo": "Prefix shortcuts",
  "Somente tickers de 6 caracteres (contratos padrão)": "Only 6-character tickers (standard contracts)",
  "Os arquivos são publicados pela B3 apenas em dias úteis, normalmente após o fechamento do pregão.": "The files are published by B3 only on business days, usually after the close of trading.",
  "Baixando e processando o arquivo da B3 — isso pode levar até um minuto…": "Downloading and processing the B3 file. This may take up to a minute…",
  "Não foi possível concluir a consulta.": "Could not complete the query.",
  "cotações": "quotes",
  "(de": "(of",
  "no arquivo)": "in the file)",
  "Filtrar ticker…": "Filter ticker…",
  "Filtrar por ticker": "Filter by ticker",
  "Baixar CSV": "Download CSV",
  "Planilha para FW17": "Spreadsheet for FW17",
  "Ver JSON": "View JSON",
  "Nenhuma cotação encontrada com os filtros atuais.": "No quotes found with the current filters.",
  "Clique para ordenar": "Click to sort",
  "Página": "Page",
  "Escolha a data do pregão e clique em": "Choose the trading date and click",
  "Planilha de": "Spreadsheet to",
  "apoio à digitação": "support data entry",
  "na transação FW17 do SAP GUI — não é carga automática nem upload. Traz uma linha por instrumento, a partir das": "in SAP GUI transaction FW17. It is not an automatic load or upload. It has one row per instrument, from the",
  "cotações do filtro e da busca ativos.": "quotes in the active filter and search.",
  "As colunas de": "The columns under",
  "Dados do instrumento": "Instrument data",
  "vêm da fonte oficial (B3 / Tesouro Nacional) e as de": "come from the official source (B3 / National Treasury) and those under",
  "Preencher no SAP": "Fill in SAP",
  "ficam em branco de propósito, porque dependem da configuração do cliente.": "are left blank on purpose, because they depend on the client's configuration.",
  "Data de referência": "Reference date",
  "instrumentos serão exportados. Se um instrumento aparece em mais de um dia, vale a cotação mais recente até a data de referência.": "instruments will be exported. If an instrument appears on more than one day, the most recent quote up to the reference date applies.",
  "Cancelar": "Cancel",
  "Gerando…": "Generating…",
  "Aplicativo não oficial. Dados públicos da B3 (Pesquisa por Pregão) — confira sempre as fontes oficiais antes de decisões de investimento.": "Unofficial application. Public B3 data (Trading Session Search). Always check the official sources before investment decisions.",
  "Cotações de Derivativos — B3 | Dexterity IT Solutions": "Derivatives Quotes: B3 | Dexterity IT Solutions",
  "Consulta de ajustes e cotações dos contratos futuros da B3, direto dos arquivos oficiais da Pesquisa por Pregão.": "Settlement prices and quotes for B3 futures contracts, straight from the official Trading Session Search files.",
  "Ocorreu um erro inesperado ao processar o pedido.": "An unexpected error occurred while processing the request.",
  "Cotação de Títulos Públicos: taxas e preços do Tesouro Direto | Dexterity": "Brazilian Government Bond Quotes: Tesouro Direto rates and prices | Dexterity",
  "Ir para a cotação": "Go to the quotes",
  "Cotação de Títulos Públicos": "Brazilian Government Bond Quotes",
  "Ferramentas": "Tools",
  "Renda fixa · Tesouro Direto": "Fixed income · Tesouro Direto",
  "Taxas e preços unitários de todos os títulos do Tesouro Direto no último pregão ou na data que você escolher, com a variação contra o pregão anterior, o histórico diário de cada título e a exportação para o Excel — direto do consolidado oficial do Tesouro Nacional.": "Rates and unit prices of every Tesouro Direto bond on the latest trading day or on the date you choose, with the change against the previous trading day, the daily history of each bond and export to Excel, straight from the National Treasury's official consolidated file.",
  "Data da cotação": "Quote date",
  "Pregão": "Trading day",
  "Último pregão": "Latest trading day",
  "Buscando o último pregão publicado pelo Tesouro…": "Fetching the latest trading day published by the Treasury…",
  "Títulos": "Bonds",
  "Filtrar por tipo de título": "Filter by bond type",
  "Procurar título": "Search bond",
  "ex.: IPCA+ 2035, LFT, NTN-B…": "e.g. IPCA+ 2035, LFT, NTN-B…",
  "Copiar para o Excel": "Copy to Excel",
  "Clique num título para abrir o histórico. Taxas em % ao ano e PUs em reais da janela da manhã do Tesouro Direto; a variação compara com o pregão anterior (taxa em pontos percentuais, PU base em %).": "Click a bond to open its history. Rates in % per year and unit prices (PU) in reais from Tesouro Direto's morning window; the change compares with the previous trading day (rate in percentage points, base PU in %).",
  "Histórico do título": "Bond history",
  "O histórico aparece aqui": "The history appears here",
  "as taxas de compra e de venda e os PUs do título, dia a dia, de 1 mês até todo o histórico desde 2004;": "the bond's bid and offer rates and unit prices, day by day, from 1 month to the full history since 2004;",
  "o indexador, o cupom, o fluxo de pagamento, a data de início e o prazo até o vencimento;": "the index, the coupon, the payment flow, the start date and the time to maturity;",
  "a série em CSV, pronta para o Excel.": "the series as CSV, ready for Excel.",
  "Escolha um título na tabela acima.": "Choose a bond in the table above.",
  "Guia dos tipos de título": "Guide to bond types",
  "indexador, cupom e fluxo de cada produto": "index, coupon and cash flow of each product",
  "Ferramenta de consulta e conferência, não oficial. As taxas e os preços vêm do consolidado público \"Preços e Taxas dos Títulos Públicos\" do Tesouro Transparente, publicado depois de cada dia útil, e referem-se à janela da manhã do Tesouro Direto. Confira sempre as fontes oficiais antes de decisões de investimento ou de registros contábeis. Encontrou um erro?": "An unofficial look-up and checking tool. Rates and prices come from the public consolidated file \"Preços e Taxas dos Títulos Públicos\" of Tesouro Transparente, published after each business day, and refer to Tesouro Direto's morning window. Always check the official sources before investment decisions or accounting entries. Found an error?",
  "Reportar problema": "Report a problem",
  "Outras ferramentas": "Other tools",
  "Falar com a gente": "Talk to us",
  "Fechar": "Close",
  "Gera um .xlsx com uma linha por título, para você consultar e copiar enquanto digita os instrumentos na transação FW17 do SAP. É uma planilha de apoio à digitação, não um arquivo de carga: nada é enviado ao SAP.": "Generates an .xlsx with one row per bond, for you to consult and copy while entering the instruments in SAP transaction FW17. It is a data-entry aid, not an upload file: nothing is sent to SAP.",
  "(cerceta) vêm da fonte oficial (B3 / Tesouro Nacional). As colunas de": "(teal) come from the official source (B3 / National Treasury). The columns under",
  "(âmbar) ficam em branco de propósito, porque dependem da configuração do cliente.": "(amber) are left blank on purpose, because they depend on the client's configuration.",
  "Baixar planilha (.xlsx)": "Download spreadsheet (.xlsx)",
  "Prefixado": "Fixed rate",
  "Prefixado c/ juros": "Fixed rate with coupons",
  "Sem conexão com o servidor da ferramenta. Verifique a internet e tente de novo.": "No connection to the tool's server. Check your internet and try again.",
  "Buscando as cotações de {} no Tesouro…": "Fetching the quotes for {} from the Treasury…",
  "Tesouro Transparente · carregando…": "Tesouro Transparente · loading…",
  "Tesouro Transparente · indisponível": "Tesouro Transparente · unavailable",
  "tentar de novo": "try again",
  "Cotações de": "Quotes for",
  "· variação contra {}": "· change against {}",
  "Tesouro Transparente ✓ · {} títulos": "Tesouro Transparente ✓ · {} bonds",
  "arquivo atualizado em {}": "file updated on {}",
  "O Tesouro ainda não publicou {}: o consolidado sai depois do fechamento de cada dia útil. Valem as cotações do último pregão publicado,": "The Treasury has not published {} yet: the consolidated file comes out after the close of each business day. The quotes shown are those of the latest published trading day,",
  "{} ({}) não teve pregão do Tesouro Direto — fim de semana ou feriado. Valem as cotações do pregão anterior,": "{} ({}) had no Tesouro Direto trading (weekend or holiday). The quotes shown are those of the previous trading day,",
  "O consolidado do Tesouro começa em 31/12/2004. Escolha uma data a partir dela.": "The Treasury's consolidated file starts on 31 Dec 2004. Choose a date from then on.",
  "Todos": "All",
  "Mostrar todos os tipos": "Show all types",
  "Lendo o consolidado de preços e taxas do Tesouro…": "Reading the Treasury's consolidated price and rate file…",
  "Não foi possível buscar as cotações": "Could not fetch the quotes",
  "Tentar de novo": "Try again",
  "{}{} · pregão de {}": "{}{} · trading day {}",
  "título": "bond",
  "títulos": "bonds",
  "de {}": "of {}",
  "Nenhum título com esses filtros.": "No bonds match these filters.",
  "Limpar filtros": "Clear filters",
  "Cotações dos títulos": "Bond quotes",
  "Nada para exportar com os filtros atuais.": "Nothing to export with the current filters.",
  "CSV com {} {} baixado.": "CSV with {} {} downloaded.",
  "Nada para copiar com os filtros atuais.": "Nothing to copy with the current filters.",
  "{} {} — cole no Excel.": "{} {}. Paste into Excel.",
  "título copiado": "bond copied",
  "títulos copiados": "bonds copied",
  "a biblioteca de planilhas demorou demais para carregar": "the spreadsheet library took too long to load",
  "ExcelJS indisponível": "ExcelJS unavailable",
  "falha ao baixar a biblioteca de planilhas": "failed to download the spreadsheet library",
  "{} {} do pregão de {}, conforme os filtros atuais.": "{} {} from trading day {}, with the current filters.",
  "Planilha FW17 com {} {} baixada.": "FW17 spreadsheet with {} {} downloaded.",
  "Não foi possível gerar a planilha: {}.": "Could not generate the spreadsheet: {}.",
  "antes de 31/12/2004": "before 31 Dec 2004",
  "Taxa compra": "Bid rate",
  "Taxa venda": "Offer rate",
  "Sem cotações no período escolhido.": "No quotes in the chosen period.",
  "{} do {} de {} a {}": "{} of {} from {} to {}",
  "Taxas de compra e de venda": "Bid and offer rates",
  "PU base e PU de compra": "Base PU and bid PU",
  "Taxas": "Rates",
  "Preços": "Prices",
  "PU em R$": "PU in R$",
  "Não foi possível buscar o histórico": "Could not fetch the history",
  "Lendo todo o histórico do Tesouro desde 2004 (pode levar alguns segundos)…": "Reading the Treasury's full history since 2004 (it may take a few seconds)…",
  "Buscando {} de histórico…": "Fetching {} of history…",
  "Cotações diárias do título": "Daily bond quotes",
  "{} de {} a {}": "{} from {} to {}",
  "Pregões no período": "Trading days in the period",
  "Var. taxa venda": "Offer rate change",
  "de {}% para {}%": "from {}% to {}%",
  "Var. PU base": "Base PU change",
  "de R$ {} para R$ {}": "from R$ {} to R$ {}",
  "Faixa da taxa venda": "Offer rate range",
  "mínima e máxima no período": "low and high in the period",
  "Cotações diárias": "Daily quotes",
  "Baixar CSV da série": "Download series CSV",
  "até {}": "to {}",
  "Mostrar só os últimos {}": "Show only the last {}",
  "Mostrar todos os {} pregões": "Show all {} trading days",
  "Fechar o histórico": "Close the history",
  "{} · vence em {}": "{} · matures on {}",
  "Indexador": "Index",
  "Cupom": "Coupon",
  "Fluxo de pagamento": "Payment flow",
  "Prazo": "Tenor",
  "Período": "Period",
  "Mostrar": "Show",
  "Este título não está no pregão de {} da tabela (vencido ou ainda não lançado na data) — o histórico abaixo é o que o Tesouro publicou.": "This bond is not in the table's trading day of {} (matured or not yet issued on that date). The history below is what the Treasury published.",
  "PU compra · venda": "Bid · offer PU",
  "PU base": "Base PU",
  "{} no dia": "{} on the day",
  "CSV com {} pregões baixado.": "CSV with {} trading days downloaded.",
  "Título": "Bond",
  "Sigla": "Code",
  "No": "For",
  "e no": "and for",
  "o ano do nome é o da primeira parcela, não o do vencimento: o RendA+ 2065 vence em 15/12/2084 e o Educa+ 2026 em 15/12/2030. Os dois têm a sigla NTN-B1.": "the year in the name is that of the first instalment, not of maturity: RendA+ 2065 matures on 15 Dec 2084 and Educa+ 2026 on 15 Dec 2030. Both carry the code NTN-B1.",
  "(lançado em maio de 2026): pós-fixado que rende 100% da Selic, sem marcação a mercado — por isso não aparece no consolidado de preços e taxas nem nesta tabela.": "(launched in May 2026): a floating-rate bond that earns 100% of Selic, with no mark-to-market, which is why it does not appear in the consolidated price and rate file or in this table.",
  "Taxa de compra é a que o investidor recebe ao comprar o título no Tesouro Direto; taxa de venda, a usada na recompra antecipada pelo Tesouro. O PU base é o preço unitário de referência do título na data.": "The bid rate (\"taxa de compra\") is what the investor receives when buying the bond on Tesouro Direto; the offer rate (\"taxa de venda\") is the one used when the Treasury buys it back early. The base PU is the bond's reference unit price on the date.",
  "ex.: a taxa do Tesouro IPCA+ 2035 não bate com a do site do Tesouro Direto no mesmo dia": "e.g. the rate of Tesouro IPCA+ 2035 does not match the Tesouro Direto website on the same day",
  "Incluir os dados da consulta (data, filtros e título aberto)": "Include the query data (date, filters and open bond)",
  "Selic (pós-fixado)": "Selic (floating)",
  "Principal + juros no resgate": "Principal + interest at redemption",
  "VN de R$ 1.000 no vencimento": "NV of R$ 1,000 at maturity",
  "Cupons semestrais + VN no vencimento": "Semi-annual coupons + NV at maturity",
  "IPCA + taxa real": "IPCA + real rate",
  "VNA atualizado no vencimento": "Updated VNA at maturity",
  "Cupons semestrais + VNA no vencimento": "Semi-annual coupons + VNA at maturity",
  "IGP-M + taxa real": "IGP-M + real rate",
  "Cupons semestrais + VNA (IGP-M) no vencimento": "Semi-annual coupons + VNA (IGP-M) at maturity",
  "Conversão em 240 parcelas mensais": "Converted into 240 monthly instalments",
  "Conversão em 48 parcelas mensais": "Converted into 48 monthly instalments",
  "Taxa compra (% a.a.)": "Bid rate (% p.a.)",
  "Taxa venda (% a.a.)": "Offer rate (% p.a.)",
  "Var. taxa venda (p.p.)": "Offer rate change (p.p.)",
  "Dia": "Day",
  "Tudo": "All",
  "Taxa de compra": "Bid rate",
  "Taxa de venda": "Offer rate",
  "O Tesouro Transparente demorou demais para responder. Tente de novo em instantes.": "Tesouro Transparente took too long to respond. Try again in a moment.",
  "O Tesouro Transparente não respondeu. Tente de novo em instantes.": "Tesouro Transparente did not respond. Try again in a moment.",
  "Não foi possível acessar o Tesouro Transparente ({}).": "Could not reach Tesouro Transparente ({}).",
  "O Tesouro Transparente respondeu HTTP {} ao pedido do consolidado de preços e taxas.": "Tesouro Transparente returned HTTP {} to the request for the consolidated price and rate file.",
  "A leitura do consolidado do Tesouro foi interrompida ({}).": "Reading the Treasury's consolidated file was interrupted ({}).",
  "O consolidado do Tesouro começa em 31/12/2004 — escolha uma data a partir dela.": "The Treasury's consolidated file starts on 31 Dec 2004. Choose a date from then on.",
  "Não há cotação do Tesouro até a data escolhida.": "There is no Treasury quote up to the chosen date.",
})
