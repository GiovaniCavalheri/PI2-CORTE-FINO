const Database = require("../database/database");
const { idValido } = require("./validacao");

//roda o comando na transacao recebida (executar) ou, sem ela, direto no banco
async function rodar(executar, sql, valores) {
  if (executar) {
    return await executar(sql, valores);
  }
  return await new Database().ExecutaComando(sql, valores);
}

//item do descarte (tabela ITENS_DESCARTE): classe associativa entre Descarte
//e Lote. Um descarte pode tirar quantidades de varios lotes.
class It_Descarte {
  #idDescarte;
  #idLote;
  #qntDescartada;

  constructor(idDescarte, idLote, qntDescartada) {
    this.#idDescarte = idDescarte;
    this.#idLote = idLote;
    this.#qntDescartada = qntDescartada;
  }

  get idDescarte() {
    return this.#idDescarte;
  }
  set idDescarte(valor) {
    this.#idDescarte = valor;
  }

  get idLote() {
    return this.#idLote;
  }
  set idLote(valor) {
    this.#idLote = valor;
  }

  get qntDescartada() {
    return this.#qntDescartada;
  }
  set qntDescartada(valor) {
    this.#qntDescartada = valor;
  }

  //regras do item: descarte e lote validos, quantidade inteira maior que zero.
  //Devolve o texto do erro ou null
  validar() {
    if (!idValido(this.#idDescarte)) {
      return "Descarte inválido.";
    }
    if (!idValido(this.#idLote)) {
      return "Selecione o lote.";
    }
    let quantidade = Number(this.#qntDescartada);
    if (this.#qntDescartada === "" || !Number.isInteger(quantidade) || quantidade <= 0) {
      return "A quantidade tem que ser um número inteiro maior que zero.";
    }
    this.#idDescarte = Number(this.#idDescarte);
    this.#idLote = Number(this.#idLote);
    this.#qntDescartada = quantidade;
    return null;
  }

  //grava o item. executar: transacao do descarte (opcional).
  //Devolve { ok } ou { ok: false, erro }
  async cadastrar(executar) {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let result = await rodar(
      executar,
      "insert into ITENS_DESCARTE (ID_DESCARTE, ID_LOTE, QNT_DESCARTADA) values (?,?,?)",
      [this.#idDescarte, this.#idLote, this.#qntDescartada],
    );
    return { ok: result.affectedRows > 0 };
  }

  //itens de um descarte. executar: transacao (opcional)
  async listarPorDescarte(idDescarte, executar) {
    let linhas = await rodar(
      executar,
      "select * from ITENS_DESCARTE where ID_DESCARTE = ?",
      [idDescarte],
    );
    return linhas.map((linha) => It_Descarte.#deLinha(linha));
  }

  async listar() {
    let linhas = await rodar(null, "select * from ITENS_DESCARTE");
    return linhas.map((linha) => It_Descarte.#deLinha(linha));
  }

  async excluir(idDescarte, idLote) {
    let sql = "delete from ITENS_DESCARTE where ID_DESCARTE = ? and ID_LOTE = ?";
    let valores = [idDescarte, idLote];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  static #deLinha(linha) {
    return new It_Descarte(
      linha["ID_DESCARTE"],
      linha["ID_LOTE"],
      linha["QNT_DESCARTADA"],
    );
  }
}

module.exports = It_Descarte;
