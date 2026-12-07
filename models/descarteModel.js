const Database = require("../database/database");
const It_Descarte = require("./itemDescarteModel");
const { idValido, dataValida, hoje, validarPeriodo } = require("./validacao");

//descarte (tabela DESCARTE): quem descartou, quando e por que.
//Os lotes e as quantidades descartadas ficam em ITENS_DESCARTE (It_Descarte)
class Descarte {
  #id;
  #idAdm;
  #dataDescarte;
  #motivoDescarte;

  constructor(id, idAdm, dataDescarte, motivoDescarte) {
    this.#id = id;
    this.#idAdm = idAdm;
    this.#dataDescarte = dataDescarte;
    this.#motivoDescarte = motivoDescarte;
  }

  get id() {
    return this.#id;
  }
  set id(valor) {
    this.#id = valor;
  }

  get idAdm() {
    return this.#idAdm;
  }
  set idAdm(valor) {
    this.#idAdm = valor;
  }

  get dataDescarte() {
    return this.#dataDescarte;
  }
  set dataDescarte(valor) {
    this.#dataDescarte = valor;
  }

  get motivoDescarte() {
    return this.#motivoDescarte;
  }
  set motivoDescarte(valor) {
    this.#motivoDescarte = valor;
  }

  async cadastrar() {
    let sql =
      "insert into DESCARTE (ID_ADM, DATA_DESCARTE, MOTIVO_DESCARTE) values (?,?,?)";
    let valores = [this.#idAdm, this.#dataDescarte, this.#motivoDescarte];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  //os itens (ITENS_DESCARTE) saem junto (on delete cascade)
  async excluir(id) {
    let sql = "delete from DESCARTE where ID_DESCARTE = ?";
    let valores = [id];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  async listar() {
    let sql = "select * from DESCARTE";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql);

    let lista = [];
    for (let i = 0; i < linhas.length; i++) {
      let linha = linhas[i];
      let descarte = new Descarte(
        linha["ID_DESCARTE"],
        linha["ID_ADM"],
        linha["DATA_DESCARTE"],
        linha["MOTIVO_DESCARTE"],
      );

      lista.push(descarte);
    }
    return lista;
  }

  //regras do descarte (as que nao dependem do banco).
  //itens: [{ idLote, quantidade }]; o mesmo lote repetido vira um item so (soma).
  //Sem data, usa hoje. Devolve { itens } ou { erro }
  validar(itens) {
    if (typeof this.#motivoDescarte == "string") {
      this.#motivoDescarte = this.#motivoDescarte.trim();
    }
    if (!this.#dataDescarte) {
      this.#dataDescarte = hoje();
    }

    if (!idValido(this.#idAdm)) {
      return { erro: "Entre como administrador para registrar o descarte." };
    }
    if (!Array.isArray(itens) || itens.length == 0) {
      return { erro: "Selecione pelo menos um lote." };
    }
    let lista = [];
    for (let i = 0; i < itens.length; i++) {
      let item = itens[i];
      if (item == null || !idValido(item.idLote)) {
        return { erro: "Selecione o lote." };
      }
      let quantidade = Number(item.quantidade);
      if (item.quantidade === "" || !Number.isInteger(quantidade) || quantidade <= 0) {
        return { erro: "A quantidade tem que ser um número inteiro maior que zero." };
      }
      let idLote = Number(item.idLote);
      let existente = lista.find((outro) => outro.idLote == idLote);
      if (existente) {
        existente.quantidade += quantidade;
      } else {
        lista.push({ idLote: idLote, quantidade: quantidade });
      }
    }
    if (
      typeof this.#motivoDescarte != "string" ||
      this.#motivoDescarte == "" ||
      this.#motivoDescarte.length > 255
    ) {
      return { erro: "Informe o motivo do descarte (até 255 caracteres)." };
    }
    if (!dataValida(this.#dataDescarte) || this.#dataDescarte > hoje()) {
      return { erro: "Data do descarte inválida (não pode estar no futuro)." };
    }
    return { itens: lista };
  }

  //registra o descarte numa transacao: grava DESCARTE e um ITENS_DESCARTE
  //por lote, e tira as quantidades dos lotes e do estoque dos produtos.
  //itens: [{ idLote, quantidade }].
  //Devolve { ok, idDescarte } ou { ok: false, erro }.
  //dataDescarte: "AAAA-MM-DD" (se for hoje, grava tambem a hora atual)
  async registrar(itens) {
    let validacao = this.validar(itens);
    if (validacao.erro) {
      return { ok: false, erro: validacao.erro };
    }

    try {
      return await this.#gravar(validacao.itens);
    } catch (erroBanco) {
      if (erroBanco.code == "ER_NO_REFERENCED_ROW_2") {
        return { ok: false, erro: "Administrador não encontrado." };
      }
      throw erroBanco;
    }
  }

  //grava o descarte ja validado; confere o saldo de cada lote dentro da
  //transacao (regras que dependem do banco)
  async #gravar(itens) {
    let idAdm = Number(this.#idAdm);
    let dataDescarte = this.#dataDescarte;
    let motivo = this.#motivoDescarte;
    let idsLotes = itens.map((item) => item.idLote);

    let banco = new Database();
    return await banco.ExecutaTransacao(async function (executar) {
      let produtosDosLotes = await executar(
        "select ID_LOTE, ID_PRODUTO from LOTE where ID_LOTE in (?)",
        [idsLotes],
      );
      if (produtosDosLotes.length != idsLotes.length) {
        return { ok: false, erro: "Lote não encontrado." };
      }
      let produtoDoLote = new Map(
        produtosDosLotes.map((linha) => [linha.ID_LOTE, linha.ID_PRODUTO]),
      );

      //trava produtos e depois lotes (mesma ordem da venda, evita deadlock)
      await executar(
        "select ID_PRODUTO from PRODUTOS where ID_PRODUTO in (?) order by ID_PRODUTO for update",
        [[...new Set(produtoDoLote.values())]],
      );
      let lotes = await executar(
        "select ID_LOTE, CODIGO_LOTE, QNT_LOTE from LOTE where ID_LOTE in (?) order by ID_LOTE for update",
        [idsLotes],
      );
      let saldos = new Map(lotes.map((lote) => [lote.ID_LOTE, lote]));

      for (let item of itens) {
        let lote = saldos.get(item.idLote);
        if (item.quantidade > lote.QNT_LOTE) {
          return {
            ok: false,
            erro:
              "Quantidade maior que o saldo do lote " + lote.CODIGO_LOTE +
              " (" + lote.QNT_LOTE + ").",
          };
        }
      }

      let descarte = await executar(
        "insert into DESCARTE (ID_ADM, DATA_DESCARTE, MOTIVO_DESCARTE) " +
          "values (?, if(? = curdate(), now(), ?), ?)",
        [idAdm, dataDescarte, dataDescarte, motivo],
      );

      //itens gravados pelo model, na mesma transacao: se um falhar, desfaz tudo
      for (let item of itens) {
        let itemDescarte = new It_Descarte(descarte.insertId, item.idLote, item.quantidade);
        let gravou = await itemDescarte.cadastrar(executar);
        if (!gravou.ok) {
          throw new Error(gravou.erro || "Falha ao gravar o lote do descarte.");
        }
        await executar(
          "update LOTE set QNT_LOTE = QNT_LOTE - ? where ID_LOTE = ?",
          [item.quantidade, item.idLote],
        );
        await executar(
          "update PRODUTOS set QNT_ESTOQUE = greatest(QNT_ESTOQUE - ?, 0) where ID_PRODUTO = ?",
          [item.quantidade, produtoDoLote.get(item.idLote)],
        );
      }
      return { ok: true, idDescarte: descarte.insertId };
    });
  }

  //historico de descartes (mais recentes primeiro), com periodo opcional.
  //Uma linha por lote descartado (ITENS_DESCARTE).
  //Devolve { ok, descartes } ou { ok: false, erro }
  async historico(dataInicio, dataFim) {
    let periodo = validarPeriodo(dataInicio, dataFim);
    if (periodo.erro) {
      return { ok: false, erro: periodo.erro };
    }
    dataInicio = periodo.dataInicio;
    dataFim = periodo.dataFim;

    let filtros = "";
    let valores = [];
    if (dataInicio != null) {
      filtros += " and d.DATA_DESCARTE >= ?";
      valores.push(dataInicio);
    }
    if (dataFim != null) {
      filtros += " and d.DATA_DESCARTE < date_add(?, interval 1 day)";
      valores.push(dataFim);
    }

    let sql =
      "select d.ID_DESCARTE, d.DATA_DESCARTE, it.QNT_DESCARTADA, d.MOTIVO_DESCARTE, " +
      "l.ID_LOTE, l.CODIGO_LOTE, l.DATA_VALIDADE, p.ID_PRODUTO, p.NOME_PRODUTO, a.NOME_ADM " +
      "from DESCARTE d " +
      "inner join ITENS_DESCARTE it on it.ID_DESCARTE = d.ID_DESCARTE " +
      "inner join LOTE l on l.ID_LOTE = it.ID_LOTE " +
      "inner join PRODUTOS p on p.ID_PRODUTO = l.ID_PRODUTO " +
      "inner join ADMINISTRADOR a on a.ID_ADM = d.ID_ADM " +
      "where 1 = 1" +
      filtros +
      " order by d.DATA_DESCARTE desc, d.ID_DESCARTE desc, p.NOME_PRODUTO";

    let banco = new Database();
    let descartes = await banco.ExecutaComando(sql, valores);
    return { ok: true, descartes: descartes };
  }

  async alterar() {
    let sql =
      "update DESCARTE set ID_ADM = ?, DATA_DESCARTE = ?, MOTIVO_DESCARTE = ? where ID_DESCARTE = ?";
    let valores = [this.#idAdm, this.#dataDescarte, this.#motivoDescarte, this.#id];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }
}

module.exports = Descarte;
