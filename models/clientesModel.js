const Database = require("../database/database");
const Pessoa = require("./pessoaModel");
const {
  textoPreenchido,
  textoOuNulo,
  somenteDigitos,
  sqlTelefoneDigitos,
  cpfValido,
  telefoneValido,
  idValido,
  dataValida,
  hoje,
} = require("./validacao");

//Fisica (tabela CLIENTE): a pessoa que compra no site. Herda de Pessoa
//nome, e-mail, telefone (celular), endereco e senha; aqui ficam CPF, RG,
//data de nascimento e os dados que so o cliente tem. O socio (Assinatura,
//tabela SOCIO) e uma pessoa fisica com assinatura.
class Fisica extends Pessoa {
  #cpf;
  #rg;
  #dataNascimento;
  #endereco;
  #telComercial;
  #complemento;

  constructor(
    id,
    nomeCliente,
    dataNascimento,
    cpfCliente,
    rgCliente,
    emailCliente,
    enderecoCliente,
    telefone,
    telComercial,
    cep,
    cidade,
    estado,
    bairro,
    numero,
    complemento,
    senhaCliente,
  ) {
    super(id, nomeCliente, emailCliente, telefone, cep, cidade, estado, bairro, numero, senhaCliente);
    this.#cpf = cpfCliente;
    this.#rg = rgCliente;
    this.#dataNascimento = dataNascimento;
    this.#endereco = enderecoCliente;
    this.#telComercial = telComercial;
    this.#complemento = complemento;
  }

  get cpf() {
    return this.#cpf;
  }
  set cpf(valor) {
    this.#cpf = valor;
  }

  get rg() {
    return this.#rg;
  }
  set rg(valor) {
    this.#rg = valor;
  }

  get dataNascimento() {
    return this.#dataNascimento;
  }
  set dataNascimento(valor) {
    this.#dataNascimento = valor;
  }

  get endereco() {
    return this.#endereco;
  }
  set endereco(valor) {
    this.#endereco = valor;
  }

  get telComercial() {
    return this.#telComercial;
  }
  set telComercial(valor) {
    this.#telComercial = valor;
  }

  get complemento() {
    return this.#complemento;
  }
  set complemento(valor) {
    this.#complemento = valor;
  }

  //nomes antigos (iguais as colunas de CLIENTE), usados pelos controllers
  get nomeCliente() {
    return this.nome;
  }
  set nomeCliente(valor) {
    this.nome = valor;
  }
  get cpfCliente() {
    return this.#cpf;
  }
  set cpfCliente(valor) {
    this.#cpf = valor;
  }
  get rgCliente() {
    return this.#rg;
  }
  set rgCliente(valor) {
    this.#rg = valor;
  }
  get emailCliente() {
    return this.email;
  }
  set emailCliente(valor) {
    this.email = valor;
  }
  get enderecoCliente() {
    return this.#endereco;
  }
  set enderecoCliente(valor) {
    this.#endereco = valor;
  }
  get senhaCliente() {
    return this.senha;
  }
  set senhaCliente(valor) {
    this.senha = valor;
  }

  //colunas gravadas no insert, na mesma ordem dos valores
  #valoresCadastro() {
    return [
      this.nome,
      this.#dataNascimento,
      this.#cpf,
      this.#rg,
      this.email,
      this.#endereco,
      this.telefone,
      this.#telComercial,
      this.cep,
      this.cidade,
      this.estado,
      this.bairro,
      this.numero,
      this.#complemento,
      this.senha,
    ];
  }

  //regras do cliente. Obrigatorios: nome, data de nascimento, CPF (valido),
  //e-mail e celular (telefone, com DDD). Opcionais: RG, telefone comercial
  //(com DDD, fixo ou celular) e endereco (CEP e UF, se vierem, tem que estar
  //completos).
  //Monta tambem o ENDERECO_CLIENTE. Devolve o texto do erro ou null
  validar() {
    if (
      !textoPreenchido(this.nome) ||
      !textoPreenchido(this.#dataNascimento) ||
      !textoPreenchido(this.#cpf) ||
      !textoPreenchido(this.email) ||
      !textoPreenchido(this.telefone)
    ) {
      return "Preencha nome, data de nascimento, CPF, e-mail e celular.";
    }
    if (!dataValida(this.#dataNascimento) || this.#dataNascimento > hoje()) {
      return "Data de nascimento inválida.";
    }

    //CPF e CEP ficam no banco somente com os digitos
    let cpf = somenteDigitos(this.#cpf);
    if (cpf.length != 11) {
      return "O CPF precisa ter 11 dígitos.";
    }
    if (!cpfValido(cpf)) {
      return "CPF inválido. Confira os números digitados.";
    }
    //telefones ficam no banco como foram digitados; a regra confere os digitos
    if (!telefoneValido(this.telefone, true)) {
      return "Celular inválido. Informe o DDD e os 9 dígitos, ex: (18)99999-9999.";
    }
    let telComercial = textoOuNulo(this.#telComercial);
    if (telComercial != null && !telefoneValido(telComercial, false)) {
      return "Telefone comercial inválido. Informe o DDD e o número, ex: (18)3333-3333.";
    }
    //CEP e UF: regra comum a toda Pessoa
    let erroEndereco = this.validarEndereco();
    if (erroEndereco != null) {
      return erroEndereco;
    }

    this.nome = this.nome.trim();
    this.#cpf = cpf;
    this.#rg = textoOuNulo(this.#rg);
    this.email = this.email.trim();
    this.telefone = this.telefone.trim();
    this.#telComercial = telComercial;
    this.#complemento = textoOuNulo(this.#complemento);
    if (typeof this.senha != "string") {
      this.senha = null;
    }

    //ENDERECO_CLIENTE: junta as partes preenchidas ("Centro, 100, Sao Paulo, SP, 01001000")
    let partes = [
      this.bairro,
      this.numero,
      this.#complemento,
      this.cidade,
      this.estado,
      this.cep,
    ];
    let preenchidas = partes.filter((parte) => parte != null);
    this.#endereco = preenchidas.length ? preenchidas.join(", ") : null;
    return null;
  }

  //CPF (unico no banco) e celular nao podem repetir entre clientes: confere
  //antes de gravar para devolver uma mensagem em vez de erro 500.
  //Na alteracao ignora o proprio cliente. Chamado depois do validar(),
  //quando o CPF ja esta so com os digitos. Devolve a mensagem ou null
  async #jaCadastrado() {
    let sql =
      "select sum(CPF_CLIENTE = ?) as cpf, sum(" + sqlTelefoneDigitos("TELEFONE") + " = ?) as telefone from CLIENTE where ID_CLIENTE <> ?";
    let valores = [this.#cpf, somenteDigitos(this.telefone), idValido(this.id) ? this.id : 0];

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql, valores);

    if (linhas[0]["cpf"] > 0) {
      return "Este CPF já está cadastrado.";
    }
    if (linhas[0]["telefone"] > 0) {
      return "Este celular já está cadastrado.";
    }
    return null;
  }

  //devolve { ok } ou { ok: false, erro }
  async cadastrar() {
    let resultado = await this.cadastrarComId();
    return resultado.ok ? { ok: true } : resultado;
  }

  //cadastra e devolve o id gerado (o cadastro de socio usa esse id).
  //Devolve { ok, id } ou { ok: false, erro }
  async cadastrarComId() {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }
    erro = await this.#jaCadastrado();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "insert into CLIENTE (NOME_CLIENTE, DATA_NASCIMENTO, CPF_CLIENTE, RG_CLIENTE, EMAIL_CLIENTE, ENDERECO_CLIENTE, TELEFONE, TEL_COMERCIAL, CEP, CIDADE, ESTADO, BAIRRO, NUMERO, COMPLEMENTO, SENHA_CLIENTE) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
    let valores = this.#valoresCadastro();

    let banco = new Database();
    let id = await banco.ExecutaComandoLastInserted(sql, valores);
    return { ok: id > 0, id: id };
  }

  //o cliente nao pode ser excluido com pedido em aberto. Exclui numa
  //transacao, apagando junto o historico de pedidos.
  //Devolve { ok } ou { ok: false, erro }
  async excluir(id) {
    if (!idValido(id)) {
      return { ok: false, erro: "Cliente inválido." };
    }
    if (await this.possuiPedidosEmAberto(id)) {
      return {
        ok: false,
        erro: "Este cliente possui pedidos em aberto e não pode ser excluído.",
      };
    }

    let banco = new Database();
    let ok = await banco.ExecutaTransacao(async function (executar) {
      await executar(
        "delete from ENTREGA_PEDIDO where ID_PEDIDO in (select ID_PEDIDO from PEDIDOS where ID_CLIENTE = ?)",
        [id],
      );
      await executar(
        "delete from ITENS_PEDIDOS where ID_PEDIDO in (select ID_PEDIDO from PEDIDOS where ID_CLIENTE = ?)",
        [id],
      );
      await executar("delete from PEDIDOS where ID_CLIENTE = ?", [id]);
      let cliente = await executar("delete from CLIENTE where ID_CLIENTE = ?", [id]);
      return cliente.affectedRows > 0;
    });
    return { ok: ok };
  }

  //login: devolve o cliente com esse e-mail e senha, ou null
  //(o e-mail pode se repetir: procura o que tem essa senha)
  async autenticar(email, senha) {
    if (!textoPreenchido(email) || typeof senha != "string" || senha == "") {
      return null;
    }
    let clientes = await this.buscarPorEmail(email.trim());
    for (let i = 0; i < clientes.length; i++) {
      if (clientes[i].verificarSenha(senha)) {
        return clientes[i];
      }
    }
    return null;
  }

  //usado antes de excluir: o cliente (socio) nao pode ter pedido em aberto.
  //pedido em aberto = qualquer status que nao seja 'Entregue' nem 'Cancelado'
  async possuiPedidosEmAberto(id) {
    let sql =
      "select count(*) as total from PEDIDOS where ID_CLIENTE = ? and STATUS_PEDIDO not in ('Entregue', 'Cancelado')";
    let valores = [id];

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql, valores);

    return linhas[0]["total"] > 0;
  }

  async listar() {
    let sql = "select * from CLIENTE";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql);

    let lista = [];
    for (let i = 0; i < linhas.length; i++) {
      lista.push(Fisica.#deLinha(linhas[i]));
    }
    return lista;
  }

  //usado no login: o e-mail nao e unico em CLIENTE, por isso devolve uma lista
  async buscarPorEmail(email) {
    let sql = "select * from CLIENTE where EMAIL_CLIENTE = ?";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql, [email]);

    return linhas.map((linha) => Fisica.#deLinha(linha));
  }

  static #deLinha(linha) {
    return new Fisica(
      linha["ID_CLIENTE"],
      linha["NOME_CLIENTE"],
      linha["DATA_NASCIMENTO"],
      linha["CPF_CLIENTE"],
      linha["RG_CLIENTE"],
      linha["EMAIL_CLIENTE"],
      linha["ENDERECO_CLIENTE"],
      linha["TELEFONE"],
      linha["TEL_COMERCIAL"],
      linha["CEP"],
      linha["CIDADE"],
      linha["ESTADO"],
      linha["BAIRRO"],
      linha["NUMERO"],
      linha["COMPLEMENTO"],
      linha["SENHA_CLIENTE"],
    );
  }

  //na alteracao a senha nao muda. Devolve { ok } ou { ok: false, erro }
  async alterar() {
    if (!idValido(this.id)) {
      return { ok: false, erro: "Cliente inválido." };
    }
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }
    erro = await this.#jaCadastrado();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "update CLIENTE set NOME_CLIENTE = ?, DATA_NASCIMENTO = ?, CPF_CLIENTE = ?, RG_CLIENTE = ?, EMAIL_CLIENTE = ?, ENDERECO_CLIENTE = ?, TELEFONE = ?, TEL_COMERCIAL = ?, CEP = ?, CIDADE = ?, ESTADO = ?, BAIRRO = ?, NUMERO = ?, COMPLEMENTO = ? where ID_CLIENTE = ?";
    let valores = [
      this.nome,
      this.#dataNascimento,
      this.#cpf,
      this.#rg,
      this.email,
      this.#endereco,
      this.telefone,
      this.#telComercial,
      this.cep,
      this.cidade,
      this.estado,
      this.bairro,
      this.numero,
      this.#complemento,
      this.id,
    ];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return { ok: result };
  }
}

module.exports = Fisica;
