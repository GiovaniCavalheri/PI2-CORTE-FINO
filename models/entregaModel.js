const Database = require("../database/database");
const { idValido, dataValida, hoje, textoPreenchido } = require("./validacao");

//valores aceitos pela coluna STATUS_ENT (enum do banco)
const STATUS_ENTREGA = ["Em Rota de Entrega", "Entregue", "Aguardando Retirada"];

class Entrega {
  #id;
  #idPedido;
  #dataEntrega;
  #enderecoEntrega;
  #statusEnt;

  constructor(id, idPedido, dataEntrega, enderecoEntrega, statusEnt) {
    this.#id = id;
    this.#idPedido = idPedido;
    this.#dataEntrega = dataEntrega;
    this.#enderecoEntrega = enderecoEntrega;
    this.#statusEnt = statusEnt;
  }

  get id() {
    return this.#id;
  }
  set id(valor) {
    this.#id = valor;
  }

  get idPedido() {
    return this.#idPedido;
  }
  set idPedido(valor) {
    this.#idPedido = valor;
  }

  get dataEntrega() {
    return this.#dataEntrega;
  }
  set dataEntrega(valor) {
    this.#dataEntrega = valor;
  }

  get enderecoEntrega() {
    return this.#enderecoEntrega;
  }
  set enderecoEntrega(valor) {
    this.#enderecoEntrega = valor;
  }

  get statusEnt() {
    return this.#statusEnt;
  }
  set statusEnt(valor) {
    this.#statusEnt = valor;
  }

  //regras da entrega: pedido e endereco obrigatorios, status entre os do
  //banco (sem status = "Em Rota de Entrega"), data "AAAA-MM-DD" ou
  //"AAAA-MM-DD HH:MM[:SS]" (sem data = hoje). Devolve o texto do erro ou null
  validar() {
    if (!idValido(this.#idPedido)) {
      return "Selecione o pedido.";
    }
    if (!textoPreenchido(this.#enderecoEntrega) || this.#enderecoEntrega.trim().length > 255) {
      return "Informe o endereço de entrega (até 255 caracteres).";
    }
    if (this.#statusEnt == null || this.#statusEnt === "") {
      this.#statusEnt = STATUS_ENTREGA[0];
    }
    if (!STATUS_ENTREGA.includes(this.#statusEnt)) {
      return "Status da entrega inválido.";
    }
    if (this.#dataEntrega == null || this.#dataEntrega === "") {
      this.#dataEntrega = hoje();
    }
    let data = String(this.#dataEntrega);
    let hora = data.substring(10);
    if (!dataValida(data.substring(0, 10)) || (hora != "" && !/^[ T]\d{2}:\d{2}(:\d{2})?$/.test(hora))) {
      return "Data da entrega inválida.";
    }

    this.#idPedido = Number(this.#idPedido);
    this.#enderecoEntrega = this.#enderecoEntrega.trim();
    this.#dataEntrega = data.replace("T", " ");
    return null;
  }

  //grava a entrega. Devolve { ok, id } ou { ok: false, erro }
  async cadastrar() {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "insert into ENTREGA_PEDIDO (ID_PEDIDO, DATA_ENTREGA, ENDERECO_ENTREGA, STATUS_ENT) values (?,?,?,?)";
    let valores = [this.#idPedido, this.#dataEntrega, this.#enderecoEntrega, this.#statusEnt];

    let banco = new Database();
    try {
      this.#id = await banco.ExecutaComandoLastInserted(sql, valores);
    } catch (erroBanco) {
      if (erroBanco.code == "ER_NO_REFERENCED_ROW_2") {
        return { ok: false, erro: "Pedido não encontrado." };
      }
      throw erroBanco;
    }
    return { ok: true, id: this.#id };
  }

  //altera a entrega. Devolve { ok } ou { ok: false, erro }
  async alterar() {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }
    if (!idValido(this.#id)) {
      return { ok: false, erro: "Entrega inválida." };
    }

    let sql =
      "update ENTREGA_PEDIDO set ID_PEDIDO = ?, DATA_ENTREGA = ?, ENDERECO_ENTREGA = ?, STATUS_ENT = ? where ID_ENTREGA = ?";
    let valores = [
      this.#idPedido,
      this.#dataEntrega,
      this.#enderecoEntrega,
      this.#statusEnt,
      this.#id,
    ];

    let banco = new Database();
    try {
      let result = await banco.ExecutaComandoNonQuery(sql, valores);
      return { ok: result };
    } catch (erroBanco) {
      if (erroBanco.code == "ER_NO_REFERENCED_ROW_2") {
        return { ok: false, erro: "Pedido não encontrado." };
      }
      throw erroBanco;
    }
  }

  async excluir(id) {
    let sql = "delete from ENTREGA_PEDIDO where ID_ENTREGA = ?";
    let valores = [id];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  async listar() {
    let sql = "select * from ENTREGA_PEDIDO order by DATA_ENTREGA desc, ID_ENTREGA desc";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql);

    let lista = [];
    for (let i = 0; i < linhas.length; i++) {
      lista.push(Entrega.#deLinha(linhas[i]));
    }
    return lista;
  }

  //entrega pelo id, ou null se nao existir
  async buscarPorId(id) {
    let sql = "select * from ENTREGA_PEDIDO where ID_ENTREGA = ?";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql, [id]);
    if (linhas.length == 0) {
      return null;
    }
    return Entrega.#deLinha(linhas[0]);
  }

  static #deLinha(linha) {
    return new Entrega(
      linha["ID_ENTREGA"],
      linha["ID_PEDIDO"],
      linha["DATA_ENTREGA"],
      linha["ENDERECO_ENTREGA"],
      linha["STATUS_ENT"],
    );
  }
}

module.exports = Entrega;
