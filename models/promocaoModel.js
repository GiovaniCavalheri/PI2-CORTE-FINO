const Database = require("../database/database");
const It_Promo = require("./promocaoLoteModel");
const Lote = require("./loteModel");
const { idValido, dataValida, hoje } = require("./validacao");

//preco de um produto numa promocao: o preco fixo, ou o preco de venda com
//o desconto percentual. Usa os apelidos "pr" (PROMOCAO) e "p" (PRODUTOS).
const SQL_PRECO_NA_PROMOCAO =
  "coalesce(pr.PRECO_PROMOCIONAL, round(p.PRECO_VENDA * (1 - pr.DESCONTO_PORC / 100), 2))";

//preco de venda de um lote hoje: o menor preco entre as promocoes em vigor
//(ativas e com hoje dentro do periodo) ligadas ao lote (PROMOCAO_LOTE),
//ou o preco de venda do produto. "lote" e o apelido da tabela LOTE no select
//de fora; PRODUTOS tem que estar com o apelido "p".
function sqlPrecoDoLote(lote) {
  return (
    "coalesce((select min(" +
    SQL_PRECO_NA_PROMOCAO +
    ") from PROMOCAO_LOTE pl " +
    "inner join PROMOCAO pr on pr.ID_PROMOCAO = pl.ID_PROMOCAO " +
    "where pl.ID_LOTE = " +
    lote +
    ".ID_LOTE and pr.ATIVA = 1 " +
    "and curdate() between pr.DATA_INICIO and pr.DATA_FIM), p.PRECO_VENDA)"
  );
}

//lote que sai primeiro na venda: com saldo, dentro da validade, o que vence
//antes (mesma ordem da baixa em Pedidos). Apelido "p" = PRODUTOS
const SQL_PROXIMO_LOTE =
  "(select lv.ID_LOTE from LOTE lv where lv.ID_PRODUTO = p.ID_PRODUTO " +
  "and lv.QNT_LOTE > 0 and lv.DATA_VALIDADE >= curdate() " +
  "order by lv.DATA_VALIDADE, lv.ID_LOTE limit 1)";

class Promocao {
  //preco do lote, para usar num select com LOTE "l" e PRODUTOS "p"
  static SQL_PRECO_LOTE = sqlPrecoDoLote("l");

  //preco que o produto custa hoje no site: o preco do lote que sai primeiro
  //na venda (com a promocao desse lote, se houver) ou o preco de venda.
  //Para usar dentro de um select que tenha PRODUTOS com o apelido "p".
  static SQL_PRECO_ATUAL =
    "coalesce((select " +
    sqlPrecoDoLote("lp") +
    " from LOTE lp where lp.ID_LOTE = " +
    SQL_PROXIMO_LOTE +
    "), p.PRECO_VENDA)";

  #id;
  #descontoPorc;
  #dataInicio;
  #dataFim;
  #precoPromocional;
  #ativa;

  constructor(id, descontoPorc, dataInicio, dataFim, precoPromocional, ativa) {
    this.#id = id;
    this.#descontoPorc = descontoPorc;
    this.#dataInicio = dataInicio;
    this.#dataFim = dataFim;
    this.#precoPromocional = precoPromocional;
    this.#ativa = ativa;
  }

  get id() {
    return this.#id;
  }
  set id(valor) {
    this.#id = valor;
  }

  get descontoPorc() {
    return this.#descontoPorc;
  }
  set descontoPorc(valor) {
    this.#descontoPorc = valor;
  }

  get dataInicio() {
    return this.#dataInicio;
  }
  set dataInicio(valor) {
    this.#dataInicio = valor;
  }

  get dataFim() {
    return this.#dataFim;
  }
  set dataFim(valor) {
    this.#dataFim = valor;
  }

  get precoPromocional() {
    return this.#precoPromocional;
  }
  set precoPromocional(value) {
    this.#precoPromocional = value;
  }

  get ativa() {
    return this.#ativa;
  }

  set ativa(value) {
    this.#ativa = value;
  }

  async cadastrar() {
    let sql =
      "insert into PROMOCAO (DESCONTO_PORC, DATA_INICIO, DATA_FIM, PRECO_PROMOCIONAL, ATIVA) values (?,?,?,?,?)";
    let valores = [
      this.#descontoPorc,
      this.#dataInicio,
      this.#dataFim,
      this.#precoPromocional,
      this.#ativa,
    ];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  async excluir(id) {
    let sql = "delete from PROMOCAO where ID_PROMOCAO = ?";
    let valores = [id];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }

  async listar() {
    let sql = "select * from PROMOCAO";

    let banco = new Database();
    let linhas = await banco.ExecutaComando(sql);

    let lista = [];
    for (let i = 0; i < linhas.length; i++) {
      let linha = linhas[i];
      let promocao = new Promocao(
        linha["ID_PROMOCAO"],
        linha["DESCONTO_PORC"],
        linha["DATA_INICIO"],
        linha["DATA_FIM"],
        linha["PRECO_PROMOCIONAL"],
        linha["ATIVA"],
      );

      lista.push(promocao);
    }
    return lista;
  }

  //regras da promocao (as que nao dependem do banco). A promocao tem OU
  //desconto percentual OU preco fixo (o outro fica null).
  //Devolve { ids } (lotes sem repetir) ou { erro }
  validar(idsLotes) {
    if (!Array.isArray(idsLotes) || idsLotes.length == 0) {
      return { erro: "Selecione pelo menos um lote." };
    }
    for (let i = 0; i < idsLotes.length; i++) {
      if (!idValido(idsLotes[i])) {
        return { erro: "Lote inválido na seleção." };
      }
    }
    let ids = [...new Set(idsLotes.map(Number))];

    if (!dataValida(this.#dataInicio) || !dataValida(this.#dataFim)) {
      return { erro: "Informe as datas de início e de fim." };
    }
    if (this.#dataInicio > this.#dataFim) {
      return { erro: "A data de início não pode ser depois da data de fim." };
    }
    if (this.#dataFim < hoje()) {
      return { erro: "A promoção não pode terminar no passado." };
    }

    let temPercentual = this.#descontoPorc != null;
    let temPreco = this.#precoPromocional != null;
    if (temPercentual == temPreco) {
      return { erro: "Escolha desconto percentual ou preço promocional." };
    }

    if (temPercentual) {
      let desconto = Number(this.#descontoPorc);
      if (this.#descontoPorc === "" || !Number.isFinite(desconto) || desconto <= 0 || desconto >= 100) {
        return { erro: "O desconto tem que ser maior que 0% e menor que 100%." };
      }
      this.#descontoPorc = Math.round(desconto * 100) / 100;
    } else {
      let preco = Number(this.#precoPromocional);
      if (this.#precoPromocional === "" || !Number.isFinite(preco) || preco <= 0) {
        return { erro: "Informe um preço promocional maior que zero." };
      }
      //(o preco fixo so vale para lotes de um mesmo produto: conferido no banco)
      this.#precoPromocional = Math.round(preco * 100) / 100;
    }
    return { ids: ids };
  }

  //cria a promocao e liga os lotes (PROMOCAO_LOTE) numa transacao. Confere se
  //os lotes existem e estao na validade, se o preco fixo e de um produto so e
  //fica abaixo do preco de venda, e se algum lote ja esta em outra promocao
  //ativa no mesmo periodo.
  //Devolve { ok, idPromocao } ou { ok: false, erro }
  async cadastrarCompleta(idsLotes) {
    let validacao = this.validar(idsLotes);
    if (validacao.erro) {
      return { ok: false, erro: validacao.erro };
    }
    idsLotes = validacao.ids;

    let descontoPorc = this.#descontoPorc;
    let precoPromocional = this.#precoPromocional;
    let dataInicio = this.#dataInicio;
    let dataFim = this.#dataFim;

    let banco = new Database();
    return await banco.ExecutaTransacao(async function (executar) {
      let lotes = await executar(
        "select l.ID_LOTE, l.CODIGO_LOTE, l.DATA_VALIDADE, p.ID_PRODUTO, p.NOME_PRODUTO, p.PRECO_VENDA, " +
          "(l.DATA_VALIDADE < curdate()) as VENCIDO " +
          "from LOTE l inner join PRODUTOS p on p.ID_PRODUTO = l.ID_PRODUTO " +
          "where l.ID_LOTE in (?) for update",
        [idsLotes],
      );
      if (lotes.length != idsLotes.length) {
        return { ok: false, erro: "Um dos lotes não foi encontrado." };
      }
      let vencido = lotes.find((lote) => lote.VENCIDO == 1);
      if (vencido) {
        return {
          ok: false,
          erro:
            "O lote " + vencido.CODIGO_LOTE + " de " + vencido.NOME_PRODUTO +
            " já venceu: ele vai para o descarte, não para promoção.",
        };
      }

      if (precoPromocional != null) {
        //um preco fixo so faz sentido para um produto
        let produtos = new Set(lotes.map((lote) => lote.ID_PRODUTO));
        if (produtos.size != 1) {
          return {
            ok: false,
            erro: "Preço promocional fixo só pode ser usado com lotes de um mesmo produto. Para vários produtos, use percentual.",
          };
        }
        if (precoPromocional >= Number(lotes[0]["PRECO_VENDA"])) {
          return {
            ok: false,
            erro:
              "O preço promocional tem que ser menor que o preço de venda de " +
              lotes[0]["NOME_PRODUTO"] +
              " (R$ " +
              lotes[0]["PRECO_VENDA"] +
              ").",
          };
        }
      }

      //periodos se cruzam quando um comeca antes do outro terminar
      let conflitos = await executar(
        "select distinct p.NOME_PRODUTO, l.CODIGO_LOTE from PROMOCAO_LOTE pl " +
          "inner join PROMOCAO pr on pr.ID_PROMOCAO = pl.ID_PROMOCAO " +
          "inner join LOTE l on l.ID_LOTE = pl.ID_LOTE " +
          "inner join PRODUTOS p on p.ID_PRODUTO = l.ID_PRODUTO " +
          "where pl.ID_LOTE in (?) and pr.ATIVA = 1 " +
          "and pr.DATA_INICIO <= ? and pr.DATA_FIM >= ?",
        [idsLotes, dataFim, dataInicio],
      );
      if (conflitos.length > 0) {
        return {
          ok: false,
          erro:
            "Já existe promoção ativa nesse período para: " +
            conflitos
              .map((linha) => linha["NOME_PRODUTO"] + " (lote " + linha["CODIGO_LOTE"] + ")")
              .join(", ") +
            ".",
        };
      }

      let promocao = await executar(
        "insert into PROMOCAO (DESCONTO_PORC, DATA_INICIO, DATA_FIM, PRECO_PROMOCIONAL, ATIVA) values (?,?,?,?,1)",
        [descontoPorc, dataInicio, dataFim, precoPromocional],
      );
      //lotes gravados pelo model, na mesma transacao: se um falhar, desfaz tudo
      for (let i = 0; i < idsLotes.length; i++) {
        let promocaoLote = new It_Promo(promocao.insertId, idsLotes[i]);
        let gravou = await promocaoLote.cadastrar(executar);
        if (!gravou.ok) {
          throw new Error(gravou.erro || "Falha ao ligar o lote à promoção.");
        }
      }
      return { ok: true, idPromocao: promocao.insertId };
    });
  }

  //promocoes ativas que ainda nao terminaram (em vigor ou agendadas),
  //cada uma com seus lotes e o preco de cada lote na promocao
  async listarAtivas() {
    let banco = new Database();
    let linhas = await banco.ExecutaComando(
      "select pr.ID_PROMOCAO, pr.DESCONTO_PORC, pr.PRECO_PROMOCIONAL, pr.DATA_INICIO, pr.DATA_FIM, " +
        "(pr.DATA_INICIO <= curdate()) as EM_VIGOR, " +
        "l.ID_LOTE, l.CODIGO_LOTE, l.DATA_VALIDADE, l.QNT_LOTE, " +
        "p.ID_PRODUTO, p.NOME_PRODUTO, p.PRECO_VENDA, " +
        SQL_PRECO_NA_PROMOCAO +
        " as PRECO_FINAL " +
        "from PROMOCAO pr " +
        "inner join PROMOCAO_LOTE pl on pl.ID_PROMOCAO = pr.ID_PROMOCAO " +
        "inner join LOTE l on l.ID_LOTE = pl.ID_LOTE " +
        "inner join PRODUTOS p on p.ID_PRODUTO = l.ID_PRODUTO " +
        "where pr.ATIVA = 1 and pr.DATA_FIM >= curdate() " +
        "order by pr.DATA_INICIO, pr.ID_PROMOCAO, p.NOME_PRODUTO, l.DATA_VALIDADE",
    );

    //agrupa as linhas por promocao
    let promocoes = [];
    for (let i = 0; i < linhas.length; i++) {
      let linha = linhas[i];
      let atual = promocoes[promocoes.length - 1];
      if (!atual || atual.ID_PROMOCAO != linha.ID_PROMOCAO) {
        atual = {
          ID_PROMOCAO: linha.ID_PROMOCAO,
          DESCONTO_PORC: linha.DESCONTO_PORC,
          PRECO_PROMOCIONAL: linha.PRECO_PROMOCIONAL,
          DATA_INICIO: linha.DATA_INICIO,
          DATA_FIM: linha.DATA_FIM,
          EM_VIGOR: linha.EM_VIGOR == 1,
          LOTES: [],
        };
        promocoes.push(atual);
      }
      atual.LOTES.push({
        ID_LOTE: linha.ID_LOTE,
        CODIGO_LOTE: linha.CODIGO_LOTE,
        DATA_VALIDADE: linha.DATA_VALIDADE,
        QNT_LOTE: linha.QNT_LOTE,
        ID_PRODUTO: linha.ID_PRODUTO,
        NOME_PRODUTO: linha.NOME_PRODUTO,
        PRECO_VENDA: linha.PRECO_VENDA,
        PRECO_FINAL: linha.PRECO_FINAL,
      });
    }
    return promocoes;
  }

  //produtos em oferta hoje (pagina /offers do site): o lote que sai primeiro
  //na venda esta numa promocao em vigor. Se o lote estiver em mais de uma,
  //fica a de menor preco. QNT_DISPONIVEL = saldo dos lotes na validade
  async listarOfertas() {
    let banco = new Database();
    let linhas = await banco.ExecutaComando(
      "select p.ID_PRODUTO, p.NOME_PRODUTO, p.DESCRICAO, p.PRECO_VENDA, " +
        Lote.SQL_QNT_DISPONIVEL +
        " as QNT_DISPONIVEL, " +
        "c.NOME_CATEGORIA, m.NOME_MARCA, pr.DESCONTO_PORC, pr.DATA_FIM, " +
        SQL_PRECO_NA_PROMOCAO +
        " as PRECO_PROMOCIONAL " +
        "from PRODUTOS p " +
        "inner join CATEGORIAS_PRODUTO c on c.ID_CATEGORIA = p.ID_CATEGORIA " +
        "inner join MARCA m on m.ID_MARCA = p.ID_MARCA " +
        "inner join PROMOCAO_LOTE pl on pl.ID_LOTE = " +
        SQL_PROXIMO_LOTE +
        " inner join PROMOCAO pr on pr.ID_PROMOCAO = pl.ID_PROMOCAO " +
        "where pr.ATIVA = 1 and curdate() between pr.DATA_INICIO and pr.DATA_FIM " +
        "order by PRECO_PROMOCIONAL, p.NOME_PRODUTO",
    );

    //a consulta ja vem do menor preco para o maior: fica a primeira de cada produto
    let ofertas = [];
    let jaIncluidos = new Set();
    for (let i = 0; i < linhas.length; i++) {
      if (!jaIncluidos.has(linhas[i].ID_PRODUTO)) {
        jaIncluidos.add(linhas[i].ID_PRODUTO);
        ofertas.push(linhas[i]);
      }
    }
    return ofertas;
  }

  //encerra antes do fim: a promocao fica inativa e o preco volta ao normal.
  //Devolve { ok } ou { ok: false, erro }
  async encerrar(id) {
    if (!idValido(id)) {
      return { ok: false, erro: "Promoção inválida." };
    }

    let sql = "update PROMOCAO set ATIVA = 0 where ID_PROMOCAO = ? and ATIVA = 1";
    let valores = [Number(id)];

    let banco = new Database();
    let alterou = await banco.ExecutaComandoNonQuery(sql, valores);
    if (!alterou) {
      return { ok: false, erro: "Promoção não encontrada ou já encerrada." };
    }
    return { ok: true };
  }

  async alterar() {
    let sql =
      "update PROMOCAO set DESCONTO_PORC = ?, DATA_INICIO = ?, DATA_FIM = ?, PRECO_PROMOCIONAL = ?, ATIVA = ? where ID_PROMOCAO = ?";
    let valores = [
      this.#descontoPorc,
      this.#dataInicio,
      this.#dataFim,
      this.#precoPromocional,
      this.#ativa,
      this.#id,
    ];

    let banco = new Database();
    let result = await banco.ExecutaComandoNonQuery(sql, valores);

    return result;
  }
}

module.exports = Promocao;
