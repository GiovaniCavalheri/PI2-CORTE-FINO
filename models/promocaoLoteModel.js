const Database = require("../database/database");
const { idValido } = require("./validacao");

//roda o comando na transacao recebida (executar) ou, sem ela, direto no banco
async function rodar(executar, sql, valores) {
  if (executar) {
    return await executar(sql, valores);
  }
  return await new Database().ExecutaComando(sql, valores);
}

//lote em promocao (tabela PROMOCAO_LOTE): classe associativa entre Promocao
//e Lote. A promocao vale para as unidades desse lote.
class It_Promo {
  #idPromocao;
  #idLote;

  constructor(idPromocao, idLote) {
    this.#idPromocao = idPromocao;
    this.#idLote = idLote;
  }

  get idPromocao() {
    return this.#idPromocao;
  }
  set idPromocao(valor) {
    this.#idPromocao = valor;
  }

  get idLote() {
    return this.#idLote;
  }
  set idLote(valor) {
    this.#idLote = valor;
  }

  //promocao e lote validos. Devolve o texto do erro ou null
  validar() {
    if (!idValido(this.#idPromocao)) {
      return "Promoção inválida.";
    }
    if (!idValido(this.#idLote)) {
      return "Lote inválido.";
    }
    this.#idPromocao = Number(this.#idPromocao);
    this.#idLote = Number(this.#idLote);
    return null;
  }

  //liga o lote a promocao. executar: transacao da promocao (opcional).
  //Devolve { ok } ou { ok: false, erro }
  async cadastrar(executar) {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let result = await rodar(
      executar,
      "insert into PROMOCAO_LOTE (ID_PROMOCAO, ID_LOTE) values (?,?)",
      [this.#idPromocao, this.#idLote],
    );
    return { ok: result.affectedRows > 0 };
  }

  async excluir(idPromocao, idLote) {
    let sql = "delete from PROMOCAO_LOTE where ID_PROMOCAO = ? and ID_LOTE = ?";
    let valores = [idPromocao, idLote];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  //lotes de uma promocao. executar: transacao (opcional)
  async listarPorPromocao(idPromocao, executar) {
    let linhas = await rodar(
      executar,
      "select * from PROMOCAO_LOTE where ID_PROMOCAO = ?",
      [idPromocao],
    );
    return linhas.map((linha) => It_Promo.#deLinha(linha));
  }

  async listar() {
    let linhas = await rodar(null, "select * from PROMOCAO_LOTE");
    return linhas.map((linha) => It_Promo.#deLinha(linha));
  }

  static #deLinha(linha) {
    return new It_Promo(linha["ID_PROMOCAO"], linha["ID_LOTE"]);
  }
}

module.exports = It_Promo;
