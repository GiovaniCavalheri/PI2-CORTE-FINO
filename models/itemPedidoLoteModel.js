const Database = require("../database/database");
const { idValido } = require("./validacao");

//roda o comando na transacao recebida (executar) ou, sem ela, direto no banco
async function rodar(executar, sql, valores) {
  if (executar) {
    return await executar(sql, valores);
  }
  return await new Database().ExecutaComando(sql, valores);
}

//de qual lote saiu cada quantidade vendida de um item do pedido
//(usado para devolver ao lote certo quando o pedido e cancelado)
class ItemPedidoLote {
  #idPedido;
  #idProduto;
  #idLote;
  #qnt;

  constructor(idPedido, idProduto, idLote, qnt) {
    this.#idPedido = idPedido;
    this.#idProduto = idProduto;
    this.#idLote = idLote;
    this.#qnt = qnt;
  }

  get idPedido() {
    return this.#idPedido;
  }
  set idPedido(valor) {
    this.#idPedido = valor;
  }

  get idProduto() {
    return this.#idProduto;
  }
  set idProduto(valor) {
    this.#idProduto = valor;
  }

  get idLote() {
    return this.#idLote;
  }
  set idLote(valor) {
    this.#idLote = valor;
  }

  get qnt() {
    return this.#qnt;
  }
  set qnt(valor) {
    this.#qnt = valor;
  }

  //regras: pedido, produto e lote validos e quantidade inteira maior que zero.
  //Devolve o texto do erro ou null
  validar() {
    if (!idValido(this.#idPedido) || !idValido(this.#idProduto) || !idValido(this.#idLote)) {
      return "Pedido, produto ou lote inválido.";
    }
    let quantidade = Number(this.#qnt);
    if (!Number.isInteger(quantidade) || quantidade <= 0) {
      return "A quantidade tem que ser um número inteiro maior que zero.";
    }

    this.#idPedido = Number(this.#idPedido);
    this.#idProduto = Number(this.#idProduto);
    this.#idLote = Number(this.#idLote);
    this.#qnt = quantidade;
    return null;
  }

  //grava a saida do lote. executar: transacao do pedido (opcional).
  //Devolve { ok } ou { ok: false, erro }
  async cadastrar(executar) {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "insert into ITENS_PEDIDO_LOTE (ID_PEDIDO, ID_PRODUTO, ID_LOTE, QNT) values (?,?,?,?)";
    let valores = [this.#idPedido, this.#idProduto, this.#idLote, this.#qnt];

    let result = await rodar(executar, sql, valores);
    return { ok: result.affectedRows > 0 };
  }

  //saidas de lote de um pedido. executar: transacao (opcional)
  async listarPorPedido(idPedido, executar) {
    let linhas = await rodar(
      executar,
      "select * from ITENS_PEDIDO_LOTE where ID_PEDIDO = ?",
      [idPedido],
    );
    return linhas.map((linha) => ItemPedidoLote.#deLinha(linha));
  }

  async listar() {
    let linhas = await rodar(null, "select * from ITENS_PEDIDO_LOTE");
    return linhas.map((linha) => ItemPedidoLote.#deLinha(linha));
  }

  async alterar() {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "update ITENS_PEDIDO_LOTE set QNT = ? where ID_PEDIDO = ? and ID_PRODUTO = ? and ID_LOTE = ?";
    let valores = [this.#qnt, this.#idPedido, this.#idProduto, this.#idLote];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);
    return { ok: result };
  }

  async excluir(idPedido, idProduto, idLote) {
    let sql =
      "delete from ITENS_PEDIDO_LOTE where ID_PEDIDO = ? and ID_PRODUTO = ? and ID_LOTE = ?";
    let valores = [idPedido, idProduto, idLote];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  static #deLinha(linha) {
    return new ItemPedidoLote(
      linha["ID_PEDIDO"],
      linha["ID_PRODUTO"],
      linha["ID_LOTE"],
      linha["QNT"],
    );
  }
}

module.exports = ItemPedidoLote;
