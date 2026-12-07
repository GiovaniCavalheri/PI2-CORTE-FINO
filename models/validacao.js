//funcoes de apoio para as regras de validacao dos models
//(compra, descarte, lote, promocao, relatorios, cliente e fornecedor)

//inteiro maior que zero (aceita texto vindo da URL ou do formulario)
function idValido(valor) {
  let numero = Number(valor);
  return valor !== "" && valor !== null && Number.isInteger(numero) && numero > 0;
}

//id opcional de filtro: null se nao veio, o numero se valido, false se invalido
function idOpcional(valor) {
  if (valor === undefined || valor === null || valor === "") {
    return null;
  }
  return idValido(valor) ? Number(valor) : false;
}

//data no formato "AAAA-MM-DD" e que existe no calendario (rejeita 2026-02-30)
function dataValida(valor) {
  if (typeof valor != "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  let data = new Date(valor + "T00:00:00Z");
  return !isNaN(data) && data.toISOString().substring(0, 10) == valor;
}

//data de hoje no formato "AAAA-MM-DD" (horario local do servidor)
function hoje() {
  let data = new Date();
  let mes = String(data.getMonth() + 1).padStart(2, "0");
  let dia = String(data.getDate()).padStart(2, "0");
  return data.getFullYear() + "-" + mes + "-" + dia;
}

//periodo opcional de filtro (datas vazias = sem filtro).
//Devolve { dataInicio, dataFim } (null quando nao informado) ou { erro }
function validarPeriodo(dataInicio, dataFim) {
  dataInicio = dataInicio || null;
  dataFim = dataFim || null;

  if (dataInicio != null && !dataValida(dataInicio)) {
    return { erro: "Data inicial inválida." };
  }
  if (dataFim != null && !dataValida(dataFim)) {
    return { erro: "Data final inválida." };
  }
  if (dataInicio != null && dataFim != null && dataInicio > dataFim) {
    return { erro: "A data inicial não pode ser depois da data final." };
  }
  return { dataInicio: dataInicio, dataFim: dataFim };
}

//quantidade de dias para "proximo do vencimento" (0 a 365).
//Vazio usa o padrao. Devolve o numero ou null se for invalido
function diasValidos(valor, padrao) {
  if (valor === undefined || valor === null || valor === "") {
    return padrao;
  }
  let dias = Number(valor);
  if (!Number.isInteger(dias) || dias < 0 || dias > 365) {
    return null;
  }
  return dias;
}

//true se o valor for um texto que nao esta vazio
function textoPreenchido(valor) {
  return typeof valor == "string" && valor.trim() != "";
}

//campo opcional: devolve o texto sem espacos nas pontas, ou null se veio vazio
function textoOuNulo(valor) {
  if (textoPreenchido(valor)) {
    return valor.trim();
  }
  return null;
}

//tira tudo que nao for numero: "123.456.789-00" -> "12345678900"
function somenteDigitos(valor) {
  return String(valor).replace(/\D/g, "");
}

//telefones ficam no banco como foram digitados ("(18)99999-9999"): para
//comparar so os digitos no SQL, tira da coluna os simbolos da mascara
function sqlTelefoneDigitos(coluna) {
  return "replace(replace(replace(replace(" + coluna + ", '(', ''), ')', ''), '-', ''), ' ', '')";
}

//CPF valido: 11 digitos, nao pode ser todo igual (111.111.111-11) e os dois
//ultimos digitos (verificadores) tem que bater com a conta oficial.
//Aceita com ou sem pontuacao
function cpfValido(valor) {
  let cpf = somenteDigitos(valor == null ? "" : valor);
  if (cpf.length != 11 || /^(\d)\1{10}$/.test(cpf)) {
    return false;
  }
  //1o verificador: 9 primeiros digitos com pesos 10..2
  //2o verificador: 10 primeiros digitos com pesos 11..2
  for (let tamanho = 9; tamanho <= 10; tamanho++) {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) {
      soma += Number(cpf[i]) * (tamanho + 1 - i);
    }
    let digito = ((soma * 10) % 11) % 10;
    if (digito != Number(cpf[tamanho])) {
      return false;
    }
  }
  return true;
}

//telefone com DDD, aceita com ou sem mascara:
//fixo: 10 digitos, (99)3333-3333 (depois do DDD comeca com 2 a 5)
//celular: 11 digitos, (99)99999-9999 (depois do DDD comeca com 9)
//somenteCelular = true aceita so celular
function telefoneValido(valor, somenteCelular) {
  let tel = somenteDigitos(valor == null ? "" : valor);
  //DDD: dois digitos de 1 a 9 (11 a 99, sem zero)
  if (!/^[1-9]{2}/.test(tel)) {
    return false;
  }
  let celular = tel.length == 11 && tel[2] == "9";
  let fixo = tel.length == 10 && tel[2] >= "2" && tel[2] <= "5";
  if (somenteCelular) {
    return celular;
  }
  return celular || fixo;
}

module.exports = {
  textoPreenchido,
  textoOuNulo,
  somenteDigitos,
  sqlTelefoneDigitos,
  cpfValido,
  telefoneValido,
  idValido,
  idOpcional,
  dataValida,
  hoje,
  validarPeriodo,
  diasValidos,
};
