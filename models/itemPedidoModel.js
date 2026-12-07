const Database = require("../database/database");
const { idValido, textoOuNulo } = require("./validacao");

//roda o comando na transacao recebida (executar) ou, sem ela, direto no banco
async function rodar(executar, sql, valores) {
  if (executar) {
    return await executar(sql, valores);
  }
  return await new Database().ExecutaComando(sql, valores);
}

//item do pedido (tabela ITENS_PEDIDOS): classe associativa entre Pedido e
//Lote. Cada linha diz de qual lote saiu a quantidade vendida; o produto vem
//do lote (LOTE.ID_PRODUTO). Se um produto do carrinho saiu de dois lotes,
//o pedido tem duas linhas. A observacao (opcional) e do cliente.
class ItemPedido {
  #idPedido;
  #idLote;
  #qntPedido;
  #observacaoPedido;

  constructor(idPedido, idLote, qntPedido, observacaoPedido) {
    this.#idPedido = idPedido;
    this.#idLote = idLote;
    this.#qntPedido = qntPedido;
    this.#observacaoPedido = observacaoPedido;
  }

  get idPedido() {
    return this.#idPedido;
  }
  set idPedido(valor) {
    this.#idPedido = valor;
  }

  get idLote() {
    return this.#idLote;
  }
  set idLote(valor) {
    this.#idLote = valor;
  }

  get qntPedido() {
    return this.#qntPedido;
  }
  set qntPedido(valor) {
    this.#qntPedido = valor;
  }

  get observacaoPedido() {
    return this.#observacaoPedido;
  }
  set observacaoPedido(valor) {
    this.#observacaoPedido = valor;
  }

  //regras do item: pedido e lote validos, quantidade inteira maior que
  //zero, observacao opcional (vazia = null) com ate 255 caracteres.
  //Devolve o texto do erro ou null
  validar() {
    if (!idValido(this.#idPedido)) {
      return "Pedido inválido.";
    }
    if (!idValido(this.#idLote)) {
      return "Lote inválido.";
    }
    let quantidade = Number(this.#qntPedido);
    if (!Number.isInteger(quantidade) || quantidade <= 0) {
      return "A quantidade tem que ser um número inteiro maior que zero.";
    }
    if (this.#observacaoPedido != null && typeof this.#observacaoPedido != "string") {
      return "Observação inválida.";
    }
    let observacao = textoOuNulo(this.#observacaoPedido);
    if (observacao != null && observacao.length > 255) {
      return "A observação pode ter no máximo 255 caracteres.";
    }

    this.#idPedido = Number(this.#idPedido);
    this.#idLote = Number(this.#idLote);
    this.#qntPedido = quantidade;
    this.#observacaoPedido = observacao;
    return null;
  }

  //grava o item. executar: transacao do pedido (opcional).
  //Devolve { ok } ou { ok: false, erro }
  async cadastrar(executar) {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "insert into ITENS_PEDIDOS (ID_PEDIDO, ID_LOTE, QNT_PEDIDO, OBSERVACAO_PEDIDO) values (?,?,?,?)";
    let valores = [this.#idPedido, this.#idLote, this.#qntPedido, this.#observacaoPedido];

    let result = await rodar(executar, sql, valores);
    return { ok: result.affectedRows > 0 };
  }

  //itens de um pedido. executar: transacao (opcional)
  async listarPorPedido(idPedido, executar) {
    let linhas = await rodar(
      executar,
      "select * from ITENS_PEDIDOS where ID_PEDIDO = ?",
      [idPedido],
    );
    return linhas.map((linha) => ItemPedido.#deLinha(linha));
  }

  async listar() {
    let linhas = await rodar(null, "select * from ITENS_PEDIDOS");
    return linhas.map((linha) => ItemPedido.#deLinha(linha));
  }

  //altera a quantidade e a observacao. Devolve { ok } ou { ok: false, erro }
  async alterar() {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "update ITENS_PEDIDOS set QNT_PEDIDO = ?, OBSERVACAO_PEDIDO = ? where ID_PEDIDO = ? and ID_LOTE = ?";
    let valores = [this.#qntPedido, this.#observacaoPedido, this.#idPedido, this.#idLote];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);
    return { ok: result };
  }

  async excluir(idPedido, idLote) {
    let sql = "delete from ITENS_PEDIDOS where ID_PEDIDO = ? and ID_LOTE = ?";
    let valores = [idPedido, idLote];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  static #deLinha(linha) {
    return new ItemPedido(
      linha["ID_PEDIDO"],
      linha["ID_LOTE"],
      linha["QNT_PEDIDO"],
      linha["OBSERVACAO_PEDIDO"],
    );
  }
}

module.exports = ItemPedido;
