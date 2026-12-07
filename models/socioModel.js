const Database = require("../database/database");
const Fisica = require("./clientesModel");
const { idValido, dataValida } = require("./validacao");

//Assinatura (tabela SOCIO): a assinatura de socio de uma Fisica
//(ID_SOCIO = ID_CLIENTE), com a data de adesao e a de vencimento
class Assinatura {
  #id;
  #dataAdesao;
  #dataVencimento;

  //a senha do socio fica em CLIENTE.SENHA_CLIENTE (ID_SOCIO = ID_CLIENTE)
  constructor(id, dataAdesao, dataVencimento) {
    this.#id = id;
    this.#dataAdesao = dataAdesao;
    this.#dataVencimento = dataVencimento;
  }

  get id() {
    return this.#id;
  }
  set id(valor) {
    this.#id = valor;
  }

  get dataAdesao() {
    return this.#dataAdesao;
  }
  set dataAdesao(valor) {
    this.#dataAdesao = valor;
  }

  get dataVencimento() {
    return this.#dataVencimento;
  }
  set dataVencimento(valor) {
    this.#dataVencimento = valor;
  }

  //regras do socio: id do cliente, datas validas e vencimento depois da
  //adesao. Devolve o texto do erro ou null
  validar() {
    if (!idValido(this.#id)) {
      return "Sócio inválido.";
    }
    if (!dataValida(this.#dataAdesao) || !dataValida(this.#dataVencimento)) {
      return "Informe as datas de adesão e de vencimento.";
    }
    if (this.#dataVencimento < this.#dataAdesao) {
      return "O vencimento não pode ser antes da adesão.";
    }
    return null;
  }

  //devolve { ok } ou { ok: false, erro }
  async cadastrar() {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "insert into SOCIO (ID_SOCIO, DATA_ADESAO, DATA_VENCIMENTO) values (?,?,?)";
    let valores = [this.#id, this.#dataAdesao, this.#dataVencimento];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return { ok: result };
  }

  //exclui o socio e os dados dele em CLIENTE (ID_SOCIO = ID_CLIENTE) numa transacao.
  //nao pode haver pedido em aberto: o historico (pedidos Entregues/Cancelados,
  //itens e entregas) e apagado junto. Se algo der errado no meio, nada e apagado.
  //Devolve { ok } ou { ok: false, erro }
  async excluir(id) {
    if (!idValido(id)) {
      return { ok: false, erro: "Sócio inválido." };
    }
    //o socio e um CLIENTE (ID_SOCIO = ID_CLIENTE): os pedidos ficam no cliente
    if (await new Fisica().possuiPedidosEmAberto(id)) {
      return {
        ok: false,
        erro: "Este sócio possui pedidos em aberto e não pode ser excluído.",
      };
    }

    let banco = new Database();
    let ok = await banco.ExecutaTransacao(async function (executar) {
      let socio = await executar("delete from SOCIO where ID_SOCIO = ?", [id]);
      if (socio.affectedRows == 0) {
        return false;
      }
      await executar(
        "delete from ENTREGA_PEDIDO where ID_PEDIDO in (select ID_PEDIDO from PEDIDOS where ID_CLIENTE = ?)",
        [id],
      );
      await executar(
        "delete from ITENS_PEDIDOS where ID_PEDIDO in (select ID_PEDIDO from PEDIDOS where ID_CLIENTE = ?)",
        [id],
      );
      await executar("delete from PEDIDOS where ID_CLIENTE = ?", [id]);
      await executar("delete from CLIENTE where ID_CLIENTE = ?", [id]);
      return true;
    });
    return { ok: ok };
  }

  async listar() {
    let sql = "select * from SOCIO";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql);

    let lista = [];
    for (let i = 0; i < linhas.length; i++) {
      let linha = linhas[i];
      let socio = new Assinatura(
        linha["ID_SOCIO"],
        linha["DATA_ADESAO"],
        linha["DATA_VENCIMENTO"],
      );

      lista.push(socio);
    }
    return lista;
  }

  //listagem com JOIN para trazer os dados do cliente (ID_SOCIO = ID_CLIENTE)
  async listarDetalhado() {
    let sql =
      "select c.ID_CLIENTE, c.NOME_CLIENTE, c.DATA_NASCIMENTO, c.CPF_CLIENTE, c.RG_CLIENTE, " +
      "c.EMAIL_CLIENTE, c.TELEFONE, c.TEL_COMERCIAL, c.CEP, c.CIDADE, c.ESTADO, c.BAIRRO, " +
      "c.NUMERO, c.COMPLEMENTO, s.DATA_ADESAO, s.DATA_VENCIMENTO " +
      "from SOCIO s " +
      "inner join CLIENTE c on c.ID_CLIENTE = s.ID_SOCIO " +
      "order by c.NOME_CLIENTE";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql);

    return linhas;
  }

  //devolve { ok } ou { ok: false, erro }
  async alterar() {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "update SOCIO set DATA_ADESAO = ?, DATA_VENCIMENTO = ? where ID_SOCIO = ?";
    let valores = [this.#dataAdesao, this.#dataVencimento, this.#id];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return { ok: result };
  }
}

module.exports = Assinatura;
