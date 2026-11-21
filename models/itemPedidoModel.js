const Database = require("../database/database");
const { idValido, textoOuNulo } = require("./validacao");

//roda o comando na transacao recebida (executar) ou, sem ela, direto no banco
async function rodar(executar, sql, valores) {
  if (executar) {
    return await executar(sql, valores);
  }
  return await new Database().ExecutaComando(sql, valores);
}

//item do pedido: qual produto, quantos e a observacao (opcional) do cliente
class ItemPedido {
  #idPedido;
  #idProduto;
  #qntPedido;
  #observacaoPedido;

  constructor(idPedido, idProduto, qntPedido, observacaoPedido) {
    this.#idPedido = idPedido;
    this.#idProduto = idProduto;
    this.#qntPedido = qntPedido;
    this.#observacaoPedido = observacaoPedido;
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

  //regras do item: pedido e produto validos, quantidade inteira maior que
  //zero, observacao opcional (vazia = null) com ate 255 caracteres.
  //Devolve o texto do erro ou null
  validar() {
    if (!idValido(this.#idPedido)) {
      return "Pedido inválido.";
    }
    if (!idValido(this.#idProduto)) {
      return "Produto inválido.";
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
    this.#idProduto = Number(this.#idProduto);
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
      "insert into ITENS_PEDIDOS (ID_PRODUTO, ID_PEDIDO, QNT_PEDIDO, OBSERVACAO_PEDIDO) values (?,?,?,?)";
    let valores = [this.#idProduto, this.#idPedido, this.#qntPedido, this.#observacaoPedido];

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
      "update ITENS_PEDIDOS set QNT_PEDIDO = ?, OBSERVACAO_PEDIDO = ? where ID_PEDIDO = ? and ID_PRODUTO = ?";
    let valores = [this.#qntPedido, this.#observacaoPedido, this.#idPedido, this.#idProduto];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);
    return { ok: result };
  }

  async excluir(idPedido, idProduto) {
    let sql = "delete from ITENS_PEDIDOS where ID_PEDIDO = ? and ID_PRODUTO = ?";
    let valores = [idPedido, idProduto];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  static #deLinha(linha) {
    return new ItemPedido(
      linha["ID_PEDIDO"],
      linha["ID_PRODUTO"],
      linha["QNT_PEDIDO"],
      linha["OBSERVACAO_PEDIDO"],
    );
  }
}

module.exports = ItemPedido;
