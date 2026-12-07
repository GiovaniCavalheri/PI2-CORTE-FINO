const { textoOuNulo, somenteDigitos } = require("./validacao");

//Pessoa: o que pessoa fisica (Fisica, tabela CLIENTE) e pessoa
//juridica (Juridica, tabela FORNECEDOR) tem em comum: identificacao,
//contato, endereco e senha de acesso. Nao tem tabela propria: cada subclasse
//grava os seus dados na sua tabela.
class Pessoa {
  #id;
  #nome;
  #email;
  #telefone;
  #cep;
  #cidade;
  #estado;
  #bairro;
  #numero;
  #senha;

  constructor(id, nome, email, telefone, cep, cidade, estado, bairro, numero, senha) {
    this.#id = id;
    this.#nome = nome;
    this.#email = email;
    this.#telefone = telefone;
    this.#cep = cep;
    this.#cidade = cidade;
    this.#estado = estado;
    this.#bairro = bairro;
    this.#numero = numero;
    this.#senha = senha;
  }

  get id() {
    return this.#id;
  }
  set id(valor) {
    this.#id = valor;
  }

  get nome() {
    return this.#nome;
  }
  set nome(valor) {
    this.#nome = valor;
  }

  get email() {
    return this.#email;
  }
  set email(valor) {
    this.#email = valor;
  }

  get telefone() {
    return this.#telefone;
  }
  set telefone(valor) {
    this.#telefone = valor;
  }

  get cep() {
    return this.#cep;
  }
  set cep(valor) {
    this.#cep = valor;
  }

  get cidade() {
    return this.#cidade;
  }
  set cidade(valor) {
    this.#cidade = valor;
  }

  get estado() {
    return this.#estado;
  }
  set estado(valor) {
    this.#estado = valor;
  }

  get bairro() {
    return this.#bairro;
  }
  set bairro(valor) {
    this.#bairro = valor;
  }

  get numero() {
    return this.#numero;
  }
  set numero(valor) {
    this.#numero = valor;
  }

  get senha() {
    return this.#senha;
  }
  set senha(valor) {
    this.#senha = valor;
  }

  //regras do endereco (todos opcionais): CEP com 8 digitos (fica so com os
  //digitos) e UF com 2 letras (maiusculas). Partes vazias viram null.
  //Devolve o texto do erro ou null
  validarEndereco() {
    let cep = textoOuNulo(this.#cep);
    if (cep != null) {
      cep = somenteDigitos(cep);
      if (cep.length != 8) {
        return "O CEP precisa ter 8 dígitos.";
      }
    }
    let uf = textoOuNulo(this.#estado);
    if (uf != null) {
      uf = uf.toUpperCase();
      if (uf.length != 2) {
        return "A UF precisa ter 2 letras.";
      }
    }

    this.#cep = cep;
    this.#estado = uf;
    this.#cidade = textoOuNulo(this.#cidade);
    this.#bairro = textoOuNulo(this.#bairro);
    this.#numero = textoOuNulo(this.#numero);
    return null;
  }

  //login: confere a senha digitada
  verificarSenha(senhaDigitada) {
    return this.#senha === senhaDigitada;
  }
}

module.exports = Pessoa;
