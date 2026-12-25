'use client';

import { FormEvent, useEffect, useMemo, useState, useCallback } from 'react';
import {
  COLUNAS,
  PREFIXOS_SUGERIDOS,
  gerarCsv,
  type ChaveColuna,
  type Coluna,
  type Cotacao,
} from '../lib/tipos';

import {
  ROTULOS_INSTRUMENTO,
  ROTULOS_SAP,
  consolidarPorInstrumento,
  datasDisponiveis,
  gerarPlanilhaFw17,
} from '../lib/fw17';

interface RespostaApi {
  arquivo: string;
  data: string;
  tipo: string;
  total: number;
  total_no_arquivo: number;
  cotacoes: Cotacao[];
}

const LINHAS_POR_PAGINA = 100;

const formatadorInteiro = new Intl.NumberFormat('pt-BR');
const formatadorPreco = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
});

function ultimaDataUtil(): string {
  const data = new Date();
  data.setDate(data.getDate() - 1);
  while (data.getDay() === 0 || data.getDay() === 6) {
    data.setDate(data.getDate() - 1);
  }
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : iso;
}

export default function Pagina() {
  const [dataPregao, setDataPregao] = useState('');
  const [tipo, setTipo] = useState('SPRD');
  const [prefixos, setPrefixos] = useState('');
  const [somenteSeis, setSomenteSeis] = useState(false);

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<RespostaApi | null>(null);

  const [busca, setBusca] = useState('');
  const [ordenacao, setOrdenacao] = useState<{ coluna: ChaveColuna; direcao: 1 | -1 } | null>(null);
  const [pagina, setPagina] = useState(1);

  // Planilha de apoio à FW17 (modal de exportação).
  const [modalFw17, setModalFw17] = useState(false);
  const [dataFw17, setDataFw17] = useState('');
  const [gerandoFw17, setGerandoFw17] = useState(false);
  const [erroFw17, setErroFw17] = useState<string | null>(null);

  // `filtros=0` esconde o formulário (só a tabela — bom para painel).
  const [mostrarFiltros, setMostrarFiltros] = useState(true);

  // Lido no cliente: evita divergência de fuso e de query string na hidratação.
  useEffect(() => {
    const parametros = new URLSearchParams(window.location.search);
    // Modo incorporado (?embed=1, iframe do site, Notion, intranet): a classe é
    // posta no <html> pelo script do <head> (layout.tsx) antes da primeira
    // pintura, e o visual compacto vem todo do dexterity.css. Aqui só falta o
    // comportamento: buscar sozinho e abrir links externos fora da moldura.
    const modoEmbutido = document.documentElement.classList.contains('modo-embutido');
    const tipoUrl = (parametros.get('tipo') ?? '').toUpperCase();
    const dataUrl = parametros.get('data') ?? '';
    const prefixosUrl = (parametros.get('prefixos') ?? '')
      .split(',')
      .map((prefixo) => prefixo.trim().toUpperCase())
      .filter(Boolean);
    const somenteSeisUrl = parametros.get('somente6') === '1';
    const dataEscolhida = /^\d{4}-\d{2}-\d{2}$/.test(dataUrl) ? dataUrl : ultimaDataUtil();
    const tipoEscolhido = tipoUrl === 'PR' || tipoUrl === 'SPRD' ? tipoUrl : 'SPRD';

    setMostrarFiltros(parametros.get('filtros') !== '0');
    setDataPregao(dataEscolhida);
    setTipo(tipoEscolhido);
    if (prefixosUrl.length > 0) setPrefixos(prefixosUrl.join(', '));
    setSomenteSeis(somenteSeisUrl);

    if (modoEmbutido) {
      document.querySelectorAll<HTMLAnchorElement>('a[href^="http"]').forEach((ancora) => {
        ancora.target = '_blank';
        ancora.rel = 'noopener';
      });
    }

    if (modoEmbutido || parametros.get('auto') === '1') {
      void executarBusca({
        data: dataEscolhida,
        tipo: tipoEscolhido,
        prefixos: prefixosUrl,
        somenteSeis: somenteSeisUrl,
      });
    }
    // Executa uma única vez, na montagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const prefixosAtivos = useMemo(
    () =>
      prefixos
        .split(',')
        .map((prefixo) => prefixo.trim().toUpperCase())
        .filter(Boolean),
    [prefixos],
  );

  function alternarPrefixo(prefixo: string) {
    const novos = prefixosAtivos.includes(prefixo)
      ? prefixosAtivos.filter((atual) => atual !== prefixo)
      : [...prefixosAtivos, prefixo];
    setPrefixos(novos.join(', '));
  }

  async function executarBusca(opcoes: {
    data: string;
    tipo: string;
    prefixos: string[];
    somenteSeis: boolean;
  }) {
    if (!opcoes.data) {
      setErro('Escolha a data do pregão.');
      return;
    }
    setCarregando(true);
    setErro(null);
    try {
      const parametros = new URLSearchParams({ data: opcoes.data, tipo: opcoes.tipo });
      if (opcoes.prefixos.length > 0) parametros.set('prefixos', opcoes.prefixos.join(','));
      if (opcoes.somenteSeis) parametros.set('somente6', '1');

      const resposta = await fetch(`/api/cotacoes?${parametros.toString()}`);
      const corpo = await resposta.json();
      if (!resposta.ok) {
        throw new Error(corpo?.erro ?? `A consulta falhou (HTTP ${resposta.status}).`);
      }
      setResultado(corpo as RespostaApi);
      setBusca('');
      setPagina(1);
    } catch (excecao) {
      setResultado(null);
      setErro(excecao instanceof Error ? excecao.message : 'Ocorreu um erro inesperado.');
    } finally {
      setCarregando(false);
    }
  }

  function buscar(evento?: FormEvent) {
    evento?.preventDefault();
    void executarBusca({
      data: dataPregao,
      tipo,
      prefixos: prefixosAtivos,
      somenteSeis,
    });
  }

  const linhas = useMemo(() => {
    if (!resultado) return [];
    let lista = resultado.cotacoes;
    const termo = busca.trim().toUpperCase();
    if (termo) {
      lista = lista.filter((cotacao) => (cotacao.ticker ?? '').toUpperCase().includes(termo));
    }
    if (ordenacao) {
      const { coluna, direcao } = ordenacao;
      lista = [...lista].sort((a, b) => {
        const valorA = a[coluna];
        const valorB = b[coluna];
        if (valorA === null || valorA === undefined) return 1;
        if (valorB === null || valorB === undefined) return -1;
        if (typeof valorA === 'number' && typeof valorB === 'number') {
          return (valorA - valorB) * direcao;
        }
        return String(valorA).localeCompare(String(valorB), 'pt-BR') * direcao;
      });
    }
    return lista;
  }, [resultado, busca, ordenacao]);

  const totalPaginas = Math.max(1, Math.ceil(linhas.length / LINHAS_POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const linhasDaPagina = linhas.slice(
    (paginaAtual - 1) * LINHAS_POR_PAGINA,
    paginaAtual * LINHAS_POR_PAGINA,
  );

  function ordenarPor(coluna: ChaveColuna) {
    setPagina(1);
    setOrdenacao((atual) =>
      atual?.coluna === coluna
        ? { coluna, direcao: atual.direcao === 1 ? -1 : 1 }
        : { coluna, direcao: 1 },
    );
  }

  function baixarCsv() {
    if (!resultado) return;
    const blob = new Blob([gerarCsv(linhas)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const ancora = document.createElement('a');
    ancora.href = url;
    ancora.download = `cotacoes_${resultado.tipo}_${resultado.data}.csv`;
    ancora.click();
    URL.revokeObjectURL(url);
  }

  // As linhas do filtro/busca ativo, consolidadas: um instrumento por linha.
  const datasFw17 = useMemo(() => datasDisponiveis(linhas), [linhas]);
  const instrumentosFw17 = useMemo(
    () => (dataFw17 ? consolidarPorInstrumento(linhas, dataFw17) : []),
    [linhas, dataFw17],
  );

  function abrirFw17() {
    setDataFw17(datasFw17[0] ?? '');
    setErroFw17(null);
    setModalFw17(true);
  }

  // Fechar durante a geração deixava o erro (setErroFw17) ser escrito num diálogo que já sumiu,
  // e o download chegava de repente depois dele fechar. A geração é curta: enquanto ela corre,
  // o diálogo fica, para o resultado ter onde aparecer.
  const fecharModalFw17 = useCallback(() => {
    if (gerandoFw17) return;
    setModalFw17(false);
  }, [gerandoFw17]);

  useEffect(() => {
    if (!modalFw17) return;
    const fechar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') fecharModalFw17();
    };
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [modalFw17, fecharModalFw17]);

  async function baixarFw17() {
    if (instrumentosFw17.length === 0) return;
    setGerandoFw17(true);
    setErroFw17(null);
    try {
      const blob = await gerarPlanilhaFw17(instrumentosFw17);
      const url = URL.createObjectURL(blob);
      const ancora = document.createElement('a');
      ancora.href = url;
      ancora.download = `fw17_instrumentos_${dataFw17}.xlsx`;
      ancora.click();
      URL.revokeObjectURL(url);
      setModalFw17(false);
    } catch (erro) {
      // sem isto, falha ao carregar o chunk do exceljs (rede, deploy novo) fica indiagnosticável
      console.error('Falha ao gerar a planilha FW17:', erro);
      setErroFw17('Não foi possível gerar a planilha. Tente novamente.');
    } finally {
      setGerandoFw17(false);
    }
  }

  function renderizarValor(cotacao: Cotacao, coluna: Coluna) {
    const valor = cotacao[coluna.chave];
    if (valor === null || valor === undefined || valor === '') {
      return <span className="vazio">—</span>;
    }
    switch (coluna.tipo) {
      case 'data':
        return formatarData(String(valor));
      case 'inteiro':
        return formatadorInteiro.format(Number(valor));
      case 'preco': {
        const numero = Number(valor);
        const texto = formatadorPreco.format(numero);
        if (coluna.chave === 'adjusted_quote_change_pct') {
          // Alta em cerceta, baixa em âmbar — vermelho fica reservado a erro.
          const classe = numero > 0 ? 'dxt-up' : numero < 0 ? 'dxt-down' : '';
          return <span className={classe}>{texto}</span>;
        }
        return texto;
      }
      default:
        return String(valor);
    }
  }

  const urlJson = resultado
    ? `/api/cotacoes?data=${resultado.data}&tipo=${resultado.tipo}` +
      (prefixosAtivos.length > 0 ? `&prefixos=${prefixosAtivos.join(',')}` : '') +
      (somenteSeis ? '&somente6=1' : '')
    : null;

  return (
    <>
      <header className="dxt-pagehead">
        <div className="dxt-pagehead-inner">
          <div style={{ minWidth: 0 }}>
            <span className="dxt-eyebrow" id="sobrancelha">
              01 / Dados de mercado · Ajustes do pregão
            </span>
            <h1>Derivativos listados B3</h1>
            <p>
              Ajustes e cotações dos contratos futuros, direto dos arquivos oficiais da Pesquisa por
              Pregão da B3.
            </p>
          </div>
        </div>
      </header>

      <main>
        {mostrarFiltros && (
        <section className="dxt-card dxt-card-body cartao">
          <form onSubmit={buscar} className="formulario">
            <div className="campo">
              <label htmlFor="data" className="dxt-label">
                Data do pregão
              </label>
              <input
                id="data"
                className="dxt-input"
                type="date"
                value={dataPregao}
                onChange={(evento) => setDataPregao(evento.target.value)}
                required
              />
            </div>

            <div className="campo">
              <label htmlFor="tipo" className="dxt-label">
                Arquivo
              </label>
              <select
                id="tipo"
                className="dxt-select"
                value={tipo}
                onChange={(evento) => setTipo(evento.target.value)}
              >
                <option value="SPRD">SPRD — Derivativos (ajustes do pregão)</option>
                <option value="PR">PR — Price Report completo (arquivo grande)</option>
              </select>
            </div>

            <div className="campo campo-prefixos">
              <label htmlFor="prefixos" className="dxt-label">
                Prefixos de ticker (vazio = todas as cotações)
              </label>
              <input
                id="prefixos"
                className="dxt-input"
                type="text"
                placeholder="Ex.: DI1, DOL, WIN"
                value={prefixos}
                onChange={(evento) => setPrefixos(evento.target.value)}
              />
            </div>

            <div className="campo campo-acao">
              <button type="submit" className="dxt-btn" disabled={carregando}>
                {carregando ? 'Consultando…' : 'Buscar cotações'}
              </button>
            </div>
          </form>

          <div className="chips" role="group" aria-label="Atalhos de prefixo">
            {PREFIXOS_SUGERIDOS.map((prefixo) => (
              <button
                key={prefixo}
                type="button"
                className={`dxt-chip${prefixosAtivos.includes(prefixo) ? ' is-active' : ''}`}
                aria-pressed={prefixosAtivos.includes(prefixo)}
                onClick={() => alternarPrefixo(prefixo)}
              >
                {prefixo}
              </button>
            ))}
            <label className="opcao-seis">
              <input
                type="checkbox"
                checked={somenteSeis}
                onChange={(evento) => setSomenteSeis(evento.target.checked)}
              />
              Somente tickers de 6 caracteres (contratos padrão)
            </label>
          </div>

          <p className="dica">
            Os arquivos são publicados pela B3 apenas em dias úteis, normalmente após o fechamento
            do pregão.
          </p>
        </section>
        )}

        {carregando && (
          <section className="dxt-card dxt-card-body cartao aviso-carregando">
            <span className="girador" aria-hidden="true" />
            Baixando e processando o arquivo da B3 — isso pode levar até um minuto…
          </section>
        )}

        {erro && !carregando && (
          <section className="dxt-card dxt-card-body cartao alerta-erro" role="alert">
            <strong>Não foi possível concluir a consulta.</strong>
            <span>{erro}</span>
          </section>
        )}

        {resultado && !carregando && (
          <section className="dxt-card cartao resultados">
            <div className="barra-resultados">
              <div className="resumo">
                <strong>{formatadorInteiro.format(resultado.total)}</strong> cotações
                {resultado.total !== resultado.total_no_arquivo && (
                  <>
                    {' '}
                    (de {formatadorInteiro.format(resultado.total_no_arquivo)} no arquivo)
                  </>
                )}
                {' — '}
                <code>{resultado.arquivo}</code>
              </div>
              <div className="acoes">
                <input
                  type="search"
                  className="dxt-input"
                  placeholder="Filtrar ticker…"
                  value={busca}
                  onChange={(evento) => {
                    setBusca(evento.target.value);
                    setPagina(1);
                  }}
                  aria-label="Filtrar por ticker"
                />
                <button
                  type="button"
                  className="dxt-btn dxt-btn--ghost dxt-btn--sm"
                  onClick={baixarCsv}
                  disabled={linhas.length === 0}
                >
                  Baixar CSV
                </button>
                <button
                  type="button"
                  className="dxt-btn dxt-btn--ghost dxt-btn--sm"
                  onClick={abrirFw17}
                  disabled={linhas.length === 0}
                >
                  Planilha para FW17
                </button>
                {urlJson && (
                  <a className="ligacao-json" href={urlJson} target="_blank" rel="noreferrer">
                    Ver JSON
                  </a>
                )}
              </div>
            </div>

            {linhas.length === 0 ? (
              <p className="sem-registros">Nenhuma cotação encontrada com os filtros atuais.</p>
            ) : (
              <>
                <div className="tabela-rolagem">
                  <table>
                    <thead>
                      <tr>
                        {COLUNAS.map((coluna) => (
                          <th
                            key={coluna.chave}
                            className={coluna.tipo === 'texto' || coluna.tipo === 'data' ? '' : 'numerica'}
                            onClick={() => ordenarPor(coluna.chave)}
                            title="Clique para ordenar"
                          >
                            {coluna.rotulo}
                            {ordenacao?.coluna === coluna.chave && (
                              <span className="seta">{ordenacao.direcao === 1 ? ' ▲' : ' ▼'}</span>
                            )}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {linhasDaPagina.map((cotacao, indice) => (
                        <tr key={`${cotacao.ticker}-${cotacao.instrument_id}-${indice}`}>
                          {COLUNAS.map((coluna) => (
                            <td
                              key={coluna.chave}
                              className={
                                coluna.tipo === 'texto' || coluna.tipo === 'data' ? '' : 'numerica'
                              }
                            >
                              {renderizarValor(cotacao, coluna)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPaginas > 1 && (
                  <div className="paginacao">
                    <button type="button" onClick={() => setPagina(1)} disabled={paginaAtual === 1}>
                      «
                    </button>
                    <button
                      type="button"
                      onClick={() => setPagina(paginaAtual - 1)}
                      disabled={paginaAtual === 1}
                    >
                      ‹
                    </button>
                    <span>
                      Página {paginaAtual} de {totalPaginas}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPagina(paginaAtual + 1)}
                      disabled={paginaAtual === totalPaginas}
                    >
                      ›
                    </button>
                    <button
                      type="button"
                      onClick={() => setPagina(totalPaginas)}
                      disabled={paginaAtual === totalPaginas}
                    >
                      »
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {!resultado && !carregando && !erro && (
          <section className="dxt-card dxt-card-body cartao vazio-inicial">
            <p>
              Escolha a data do pregão e clique em <strong>Buscar cotações</strong>. Sem prefixos,
              todas as cotações do arquivo são retornadas.
            </p>
          </section>
        )}
      </main>

      {modalFw17 && (
        <div className="dxt-modal modal-fundo" onClick={fecharModalFw17}>
          <div
            className="dxt-modal-box modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-fw17"
            onClick={(evento) => evento.stopPropagation()}
          >
            <h2 id="titulo-fw17">Planilha para FW17</h2>
            <p>
              Planilha de <strong>apoio à digitação</strong> na transação FW17 do SAP GUI — não é
              carga automática nem upload. Traz uma linha por instrumento, a partir das{' '}
              {formatadorInteiro.format(linhas.length)} cotações do filtro e da busca ativos.
            </p>
            <p>
              As colunas de <strong>Dados do instrumento</strong> vêm da fonte oficial (B3 / Tesouro
              Nacional) e as de <strong>Preencher no SAP</strong> ficam em branco de propósito,
              porque dependem da configuração do cliente.
            </p>

            <div className="modal-familias">
              <div>
                <span className="modal-rotulo">Dados do instrumento</span>
                {ROTULOS_INSTRUMENTO.join(' · ')}
              </div>
              <div>
                <span className="modal-rotulo modal-rotulo-sap">Preencher no SAP</span>
                {ROTULOS_SAP.join(' · ')}
              </div>
            </div>

            <div className="campo">
              <label htmlFor="data-fw17" className="dxt-label">Data de referência</label>
              <select
                id="data-fw17"
                className="dxt-select"
                value={dataFw17}
                onChange={(evento) => setDataFw17(evento.target.value)}
              >
                {datasFw17.map((data) => (
                  <option key={data} value={data}>
                    {formatarData(data)}
                  </option>
                ))}
              </select>
            </div>

            <p className="dica">
              {formatadorInteiro.format(instrumentosFw17.length)} instrumentos serão exportados.
              Se um instrumento aparece em mais de um dia, vale a cotação mais recente até a data
              de referência.
            </p>
            {erroFw17 && (
              <p className="modal-erro" role="alert">
                {erroFw17}
              </p>
            )}

            <div className="modal-acoes">
              <button type="button" className="dxt-btn dxt-btn--ghost" onClick={fecharModalFw17} disabled={gerandoFw17}>
                Cancelar
              </button>
              <button
                type="button"
                className="dxt-btn"
                onClick={() => void baixarFw17()}
                disabled={gerandoFw17 || instrumentosFw17.length === 0}
              >
                {gerandoFw17 ? 'Gerando…' : 'Baixar .xlsx'}
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
