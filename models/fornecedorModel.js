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
} = require("./validacao");

//valores aceitos pela coluna FORMA_PAGAMENTO (enum do banco)
const FORMAS_PAGAMENTO = ["debcred", "ted", "pix", "cheque"];

//Juridica (tabela FORNECEDOR): a empresa que vende para a loja
//(realiza as Compras). Herda de Pessoa nome (razao social), e-mail,
//telefone, endereco e senha; aqui ficam CNPJ e os dados da empresa.
class Juridica extends Pessoa {
  #cnpj;
  #nomeFantasia;
  #nomeResponsavel;
  #cpfResponsavel;
  #celular;
  #formaPagamento;

  constructor(
    id,
    cnpjFornecedor,
    nomeFornecedor,
    nomeFantasia,
    nomeResponsavel,
    cpfResponsavel,
    emailFornecedor,
    telefone,
    celular,
    cep,
    cidade,
    estado,
    bairro,
    numero,
    formaPagamento,
    senhaFornecedor,
  ) {
    super(id, nomeFornecedor, emailFornecedor, telefone, cep, cidade, estado, bairro, numero, senhaFornecedor);
    this.#cnpj = cnpjFornecedor;
    this.#nomeFantasia = nomeFantasia;
    this.#nomeResponsavel = nomeResponsavel;
    this.#cpfResponsavel = cpfResponsavel;
    this.#celular = celular;
    this.#formaPagamento = formaPagamento;
  }

  get cnpj() {
    return this.#cnpj;
  }
  set cnpj(valor) {
    this.#cnpj = valor;
  }

  get nomeFantasia() {
    return this.#nomeFantasia;
  }
  set nomeFantasia(valor) {
    this.#nomeFantasia = valor;
  }

  get nomeResponsavel() {
    return this.#nomeResponsavel;
  }
  set nomeResponsavel(valor) {
    this.#nomeResponsavel = valor;
  }

  get cpfResponsavel() {
    return this.#cpfResponsavel;
  }
  set cpfResponsavel(valor) {
    this.#cpfResponsavel = valor;
  }

  get celular() {
    return this.#celular;
  }
  set celular(valor) {
    this.#celular = valor;
  }

  get formaPagamento() {
    return this.#formaPagamento;
  }
  set formaPagamento(valor) {
    this.#formaPagamento = valor;
  }

  //nomes antigos (iguais as colunas de FORNECEDOR), usados pelos controllers
  get cnpjFornecedor() {
    return this.#cnpj;
  }
  set cnpjFornecedor(valor) {
    this.#cnpj = valor;
  }
  get nomeFornecedor() {
    return this.nome;
  }
  set nomeFornecedor(valor) {
    this.nome = valor;
  }
  get emailFornecedor() {
    return this.email;
  }
  set emailFornecedor(valor) {
    this.email = valor;
  }
  get senhaFornecedor() {
    return this.senha;
  }
  set senhaFornecedor(valor) {
    this.senha = valor;
  }

  //regras do fornecedor. Obrigatorios: CNPJ (14 digitos), razao social,
  //e-mail, celular (com DDD) e forma de pagamento. Opcionais: nome fantasia,
  //responsavel, CPF do responsavel (valido), telefone (com DDD) e endereco
  //(CPF, CEP e UF, se vierem, tem que estar completos).
  //Devolve o texto do erro ou null
  validar() {
    if (
      !textoPreenchido(this.#cnpj) ||
      !textoPreenchido(this.nome) ||
      !textoPreenchido(this.email) ||
      !textoPreenchido(this.#celular)
    ) {
      return "Preencha CNPJ, razão social, e-mail e celular.";
    }
    if (!FORMAS_PAGAMENTO.includes(this.#formaPagamento)) {
      return "Selecione a forma de pagamento.";
    }

    //CNPJ, CPF e CEP ficam no banco somente com os digitos
    let cnpj = somenteDigitos(this.#cnpj);
    if (cnpj.length != 14) {
      return "O CNPJ precisa ter 14 dígitos.";
    }
    let cpf = textoOuNulo(this.#cpfResponsavel);
    if (cpf != null) {
      cpf = somenteDigitos(cpf);
      if (cpf.length != 11) {
        return "O CPF do responsável precisa ter 11 dígitos.";
      }
      if (!cpfValido(cpf)) {
        return "CPF do responsável inválido. Confira os números digitados.";
      }
    }
    //telefones ficam no banco como foram digitados; a regra confere os digitos
    if (!telefoneValido(this.#celular, true)) {
      return "Celular inválido. Informe o DDD e os 9 dígitos, ex: (18)99999-9999.";
    }
    let telefone = textoOuNulo(this.telefone);
    if (telefone != null && !telefoneValido(telefone, false)) {
      return "Telefone comercial inválido. Informe o DDD e o número, ex: (18)3333-3333.";
    }
    //CEP e UF: regra comum a toda Pessoa
    let erroEndereco = this.validarEndereco();
    if (erroEndereco != null) {
      return erroEndereco;
    }

    this.#cnpj = cnpj;
    this.nome = this.nome.trim();
    this.#nomeFantasia = textoOuNulo(this.#nomeFantasia);
    this.#nomeResponsavel = textoOuNulo(this.#nomeResponsavel);
    this.#cpfResponsavel = cpf;
    this.email = this.email.trim();
    this.telefone = telefone;
    this.#celular = this.#celular.trim();
    if (typeof this.senha != "string") {
      this.senha = null;
    }
    return null;
  }

  //CNPJ (unico no banco) e celular nao podem repetir entre fornecedores:
  //confere antes de gravar para devolver uma mensagem em vez de erro 500.
  //Na alteracao ignora o proprio fornecedor. Chamado depois do validar(),
  //quando o CNPJ ja esta so com os digitos. Devolve a mensagem ou null
  async #jaCadastrado() {
    let sql =
      "select sum(CNPJ_FORNECEDOR = ?) as cnpj, sum(" + sqlTelefoneDigitos("CELULAR") + " = ?) as celular from FORNECEDOR where ID_FORNECEDOR <> ?";
    let valores = [this.#cnpj, somenteDigitos(this.#celular), idValido(this.id) ? this.id : 0];

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql, valores);

    if (linhas[0]["cnpj"] > 0) {
      return "Este CNPJ já está cadastrado.";
    }
    if (linhas[0]["celular"] > 0) {
      return "Este celular já está cadastrado.";
    }
    return null;
  }

  //devolve { ok } ou { ok: false, erro }
  async cadastrar() {
    let erro = this.validar();
    if (erro != null) {
      return { ok: false, erro: erro };
    }
    erro = await this.#jaCadastrado();
    if (erro != null) {
      return { ok: false, erro: erro };
    }

    let sql =
      "insert into FORNECEDOR (CNPJ_FORNECEDOR, NOME_FORNECEDOR, NOME_FANTASIA, NOME_RESPONSAVEL, CPF_RESPONSAVEL, EMAIL_FORNECEDOR, TELEFONE, CELULAR, CEP, CIDADE, ESTADO, BAIRRO, NUMERO, FORMA_PAGAMENTO, SENHA_FORNECEDOR) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
    let valores = [
      this.#cnpj,
      this.nome,
      this.#nomeFantasia,
      this.#nomeResponsavel,
      this.#cpfResponsavel,
      this.email,
      this.telefone,
      this.#celular,
      this.cep,
      this.cidade,
      this.estado,
      this.bairro,
      this.numero,
      this.#formaPagamento,
      this.senha,
    ];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return { ok: result };
  }

  //o fornecedor nao pode ser excluido se tiver compras registradas.
  //Devolve { ok } ou { ok: false, erro }
  async excluir(id) {
    if (!idValido(id)) {
      return { ok: false, erro: "Fornecedor inválido." };
    }
    if (await this.possuiCompras(id)) {
      return {
        ok: false,
        erro: "Este fornecedor possui compras registradas e não pode ser excluído.",
      };
    }

    let sql = "delete from FORNECEDOR where ID_FORNECEDOR = ?";
    let valores = [id];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return { ok: result };
  }

  //login: devolve o fornecedor com esse e-mail e senha, ou null
  //(o e-mail pode se repetir: procura o que tem essa senha)
  async autenticar(email, senha) {
    if (!textoPreenchido(email) || typeof senha != "string" || senha == "") {
      return null;
    }
    let fornecedores = await this.buscarPorEmail(email.trim());
    for (let i = 0; i < fornecedores.length; i++) {
      if (fornecedores[i].verificarSenha(senha)) {
        return fornecedores[i];
      }
    }
    return null;
  }

  //usado antes de excluir: o fornecedor nao pode ter compras registradas
  async possuiCompras(id) {
    let sql = "select count(*) as total from COMPRA where ID_FORNECEDOR = ?";
    let valores = [id];

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql, valores);

    return linhas[0]["total"] > 0;
  }

  async listar() {
    let sql = "select * from FORNECEDOR";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql);

    let lista = [];
    for (let i = 0; i < linhas.length; i++) {
      lista.push(Juridica.#deLinha(linhas[i]));
    }
    return lista;
  }

  //devolve o fornecedor, ou null se o id for invalido ou nao existir
  //(usado para conferir o fornecedor logado na area do fornecedor)
  async buscarPorId(id) {
    if (!idValido(id)) {
      return null;
    }
    let sql = "select * from FORNECEDOR where ID_FORNECEDOR = ?";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql, [id]);

    if (linhas.length == 0) {
      return null;
    }
    return Juridica.#deLinha(linhas[0]);
  }

  //usado no login: o e-mail nao e unico em FORNECEDOR, por isso devolve uma lista
  async buscarPorEmail(email) {
    let sql = "select * from FORNECEDOR where EMAIL_FORNECEDOR = ?";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql, [email]);

    return linhas.map((linha) => Juridica.#deLinha(linha));
  }

  static #deLinha(linha) {
    return new Juridica(
      linha["ID_FORNECEDOR"],
      linha["CNPJ_FORNECEDOR"],
      linha["NOME_FORNECEDOR"],
      linha["NOME_FANTASIA"],
      linha["NOME_RESPONSAVEL"],
      linha["CPF_RESPONSAVEL"],
      linha["EMAIL_FORNECEDOR"],
      linha["TELEFONE"],
      linha["CELULAR"],
      linha["CEP"],
      linha["CIDADE"],
      linha["ESTADO"],
      linha["BAIRRO"],
      linha["NUMERO"],
      linha["FORMA_PAGAMENTO"],
      linha["SENHA_FORNECEDOR"],
    );
  }

  //na alteracao a senha nao muda. Devolve { ok } ou { ok: false, erro }
  async alterar() {
    if (!idValido(this.id)) {
      return { ok: false, erro: "Fornecedor inválido." };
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
      "update FORNECEDOR set CNPJ_FORNECEDOR = ?, NOME_FORNECEDOR = ?, NOME_FANTASIA = ?, NOME_RESPONSAVEL = ?, CPF_RESPONSAVEL = ?, EMAIL_FORNECEDOR = ?, TELEFONE = ?, CELULAR = ?, CEP = ?, CIDADE = ?, ESTADO = ?, BAIRRO = ?, NUMERO = ?, FORMA_PAGAMENTO = ? where ID_FORNECEDOR = ?";
    let valores = [
      this.#cnpj,
      this.nome,
      this.#nomeFantasia,
      this.#nomeResponsavel,
      this.#cpfResponsavel,
      this.email,
      this.telefone,
      this.#celular,
      this.cep,
      this.cidade,
      this.estado,
      this.bairro,
      this.numero,
      this.#formaPagamento,
      this.id,
    ];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return { ok: result };
  }
}

module.exports = Juridica;
