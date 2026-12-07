      document.addEventListener("DOMContentLoaded", function () {
        // ──────────────────────────────────────────────
        // SIDEBAR
        // ──────────────────────────────────────────────
        document
          .querySelector("#toggleSidebar")
          .addEventListener("click", function () {
            var sidebar = document.querySelector("#sidebar");
            var main = document.querySelector("#main");

            if (window.innerWidth <= 768) {
              sidebar.classList.toggle("open");
            } else {
              sidebar.classList.toggle("collapsed");
              main.classList.toggle("expanded");
            }
          });

        // ──────────────────────────────────────────────
        // NAVEGACAO ENTRE AS SECOES
        // ──────────────────────────────────────────────
        var titulos = {
          dashboard: "Painel",
          produtos: "Produtos",
          cadastros: "Categorias e Marcas",
          socios: "Sócios",
          fornecedores: "Fornecedores",
          pedidos: "Pedidos",
          compras: "Compras",
          promocoes: "Promoções",
          descartes: "Descartes",
          relatorios: "Relatórios",
        };

        function navigateTo(secao) {
          document.querySelectorAll(".page-content").forEach(function (el) {
            el.classList.remove("active");
          });
          document.querySelectorAll(".nav-link-cf").forEach(function (el) {
            el.classList.remove("active");
          });
          document.querySelector("#section-" + secao).classList.add("active");
          document
            .querySelector('[data-section="' + secao + '"]')
            .classList.add("active");
          document.querySelector("#topbarTitle").textContent = titulos[secao];
        }

        // deixa a funcao disponivel para os botoes de acesso rapido
        window.navigateTo = navigateTo;

        var listaProdutos = document.querySelector("#listaProdutos");
        var listaCategorias = document.querySelector("#listaCategorias");
        var listaMarcas = document.querySelector("#listaMarcas");
        var listaSocios = document.querySelector("#listaSocios");
        var listaFornecedores = document.querySelector("#listaFornecedores");

        async function requisicaoJson(url, configuracao) {
          var resposta = await fetch(url, configuracao);
          if (!resposta.ok) {
            // o servidor devolve { erro } (ex.: registro em uso ou duplicado)
            var corpo = await resposta.json().catch(function () {
              return {};
            });
            throw new Error(
              corpo.erro || "Falha na requisição (" + resposta.status + ").",
            );
          }
          return resposta.json();
        }

        function enviarJson(url, dados) {
          return requisicaoJson(url, {
            method: "POST",
            body: JSON.stringify(dados),
            headers: { "Content-Type": "application/json" },
          });
        }

        function linhaVazia(lista, colunas, texto) {
          var linha = document.createElement("tr");
          var celula = document.createElement("td");
          celula.colSpan = colunas;
          celula.textContent = texto;
          linha.appendChild(celula);
          lista.appendChild(linha);
        }

        function formatarCpf(cpf) {
          cpf = cpf || "";
          return cpf.length === 11
            ? cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
            : cpf;
        }

        function formatarCnpj(cnpj) {
          cnpj = cnpj || "";
          return cnpj.length === 14
            ? cnpj.replace(
                /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
                "$1.$2.$3/$4-$5",
              )
            : cnpj;
        }

        function formatarData(data) {
          // "2026-10-08" -> "08/10/2026"
          return data ? data.split("-").reverse().join("/") : "";
        }

        function hojeMais(dias) {
          var data = new Date();
          data.setDate(data.getDate() + dias);
          var mes = String(data.getMonth() + 1).padStart(2, "0");
          var dia = String(data.getDate()).padStart(2, "0");
          return data.getFullYear() + "-" + mes + "-" + dia;
        }

        function criarCelula(valor) {
          var celula = document.createElement("td");
          celula.textContent = valor == null ? "" : String(valor);
          return celula;
        }

        function criarBotaoAcao(classe, id, icone) {
          var botao = document.createElement("button");
          botao.type = "button";
          botao.className = classe;
          botao.dataset.id = id;
          var elementoIcone = document.createElement("i");
          elementoIcone.className = icone;
          botao.appendChild(elementoIcone);
          return botao;
        }

        // validade cadastrada no produto; se nao tiver, a do lote que vence
        // primeiro (marcada com "lote"); sem nenhuma das duas, "—"
        function criarCelulaValidade(produto) {
          if (produto.DATA_VALIDADE) {
            return criarCelula(formatarData(produto.DATA_VALIDADE));
          }
          if (!produto.VALIDADE_LOTE) {
            return criarCelula("—");
          }
          var celula = criarCelula(formatarData(produto.VALIDADE_LOTE) + " ");
          var marca = document.createElement("span");
          marca.className = "badge badge-cat";
          marca.textContent = "lote";
          celula.appendChild(marca);
          return celula;
        }

        function renderizarProdutos(produtos) {
          listaProdutos.replaceChildren();
          if (produtos.length === 0) {
            var linhaVazia = document.createElement("tr");
            var celulaVazia = document.createElement("td");
            celulaVazia.colSpan = 8;
            celulaVazia.textContent = "Nenhum produto cadastrado ainda.";
            linhaVazia.appendChild(celulaVazia);
            listaProdutos.appendChild(linhaVazia);
          }

          produtos.forEach(function (produto) {
            var linha = document.createElement("tr");
            linha.append(
              criarCelula(produto.ID_PRODUTO),
              criarCelula(produto.NOME_PRODUTO),
              criarCelula(produto.NOME_CATEGORIA),
              criarCelula(produto.NOME_MARCA),
              criarCelula("R$ " + produto.PRECO_VENDA),
              criarCelula(produto.QNT_ESTOQUE),
              criarCelulaValidade(produto),
            );
            var acoes = document.createElement("td");
            var editar = criarBotaoAcao(
              "btn-outline btnEditar",
              produto.ID_PRODUTO,
              "fa-solid fa-pen",
            );
            editar.dataset.nome = produto.NOME_PRODUTO || "";
            editar.dataset.categoria = produto.ID_CATEGORIA;
            editar.dataset.marca = produto.ID_MARCA;
            editar.dataset.preco = produto.PRECO_VENDA;
            editar.dataset.estoque = produto.QNT_ESTOQUE;
            editar.dataset.validade = produto.DATA_VALIDADE || "";
            editar.dataset.descricao = produto.DESCRICAO || "";
            acoes.append(
              editar,
              criarBotaoAcao(
                "btn-danger btnExcluir",
                produto.ID_PRODUTO,
                "fa-solid fa-trash",
              ),
            );
            linha.appendChild(acoes);
            listaProdutos.appendChild(linha);
          });
          document.querySelector("#totalProdutos").textContent =
            produtos.length;
        }

        function renderizarCategorias(categorias) {
          listaCategorias.replaceChildren();
          if (categorias.length === 0) {
            var linhaVazia = document.createElement("tr");
            var celulaVazia = document.createElement("td");
            celulaVazia.colSpan = 4;
            celulaVazia.textContent = "Nenhuma categoria cadastrada ainda.";
            linhaVazia.appendChild(celulaVazia);
            listaCategorias.appendChild(linhaVazia);
          }
          categorias.forEach(function (categoria) {
            var linha = document.createElement("tr");
            linha.append(
              criarCelula(categoria.id),
              criarCelula(categoria.nomeCategoria),
              criarCelula(categoria.descricao),
            );
            var acoes = document.createElement("td");
            var editar = criarBotaoAcao(
              "btn-outline btnEditarCategoria",
              categoria.id,
              "fa-solid fa-pen",
            );
            editar.dataset.nome = categoria.nomeCategoria;
            editar.dataset.descricao = categoria.descricao || "";
            acoes.append(
              editar,
              criarBotaoAcao(
                "btn-danger btnExcluirCategoria",
                categoria.id,
                "fa-solid fa-trash",
              ),
            );
            linha.appendChild(acoes);
            listaCategorias.appendChild(linha);
          });

          var select = document.querySelector("#categoriaProduto");
          var selecionada = select.value;
          select.replaceChildren(new Option("Selecione...", ""));
          categorias.forEach(function (categoria) {
            select.add(new Option(categoria.nomeCategoria, categoria.id));
          });
          select.value = selecionada;
          document.querySelector("#totalCategorias").textContent =
            categorias.length;
        }

        function renderizarMarcas(marcas) {
          listaMarcas.replaceChildren();
          if (marcas.length === 0) {
            var linhaVazia = document.createElement("tr");
            var celulaVazia = document.createElement("td");
            celulaVazia.colSpan = 3;
            celulaVazia.textContent = "Nenhuma marca cadastrada ainda.";
            linhaVazia.appendChild(celulaVazia);
            listaMarcas.appendChild(linhaVazia);
          }
          marcas.forEach(function (marca) {
            var linha = document.createElement("tr");
            linha.append(criarCelula(marca.id), criarCelula(marca.nomeMarca));
            var acoes = document.createElement("td");
            var editar = criarBotaoAcao(
              "btn-outline btnEditarMarca",
              marca.id,
              "fa-solid fa-pen",
            );
            editar.dataset.nome = marca.nomeMarca;
            acoes.append(
              editar,
              criarBotaoAcao(
                "btn-danger btnExcluirMarca",
                marca.id,
                "fa-solid fa-trash",
              ),
            );
            linha.appendChild(acoes);
            listaMarcas.appendChild(linha);
          });

          var select = document.querySelector("#marcaProduto");
          var selecionada = select.value;
          select.replaceChildren(new Option("Selecione...", ""));
          marcas.forEach(function (marca) {
            select.add(new Option(marca.nomeMarca, marca.id));
          });
          select.value = selecionada;
          document.querySelector("#totalMarcas").textContent = marcas.length;
        }

        async function carregarListas() {
          try {
            var dados = await Promise.all([
              requisicaoJson("/produto/listar"),
              requisicaoJson("/categoria/listar"),
              requisicaoJson("/marca/listar"),
              requisicaoJson("/socio/listar"),
              requisicaoJson("/fornecedor/listar"),
            ]);
            renderizarProdutos(dados[0]);
            renderizarCategorias(dados[1]);
            renderizarMarcas(dados[2]);
            renderizarSocios(dados[3]);
            renderizarFornecedores(dados[4]);
            //listas usadas nos selects de compra e relatorios
            cache.produtos = dados[0];
            cache.categorias = dados[1];
            cache.marcas = dados[2];
            cache.fornecedores = dados[4];
            preencherSelectsEstoque();
            carregarPedidos();
            carregarEstoque();
          } catch (erro) {
            alert("Não foi possível carregar os cadastros: " + erro.message);
          }
        }

        //listas carregadas em carregarListas (usadas nas telas de estoque)
        var cache = { produtos: [], categorias: [], marcas: [], fornecedores: [] };

        carregarListas();

        document.querySelectorAll(".nav-link-cf").forEach(function (link) {
          link.addEventListener("click", function (e) {
            e.preventDefault();
            navigateTo(this.getAttribute("data-section"));
          });
        });

        // ──────────────────────────────────────────────
        // PRODUTOS - GRAVAR (cadastrar ou alterar)
        // ──────────────────────────────────────────────
        var btnGravar = document.querySelector("#btnGravar");
        btnGravar.addEventListener("click", gravarProduto);

        // ──────────────────────────────────────────────
        // PRODUTOS - LOTE DE ENTRADA (so no cadastro)
        // produto que chegou precisa de lote: a quantidade do lote vira o
        // estoque. Sem lote, o produto e cadastrado com estoque 0
        // ──────────────────────────────────────────────
        var temLoteProduto = document.querySelector("#temLoteProduto");
        var loteQuantidadeProduto = document.querySelector("#loteQuantidadeProduto");

        function atualizarEstoqueDoLote() {
          if (document.querySelector("#idProduto").value != "") return;
          document.querySelector("#estoqueProduto").value = temLoteProduto.checked
            ? loteQuantidadeProduto.value || 0
            : 0;
        }

        // o estoque e sempre somente leitura: e a soma dos lotes.
        // cadastrando: mostra o lote de entrada.
        // alterando: esconde o lote (novos lotes entram pela tela de Compras)
        function modoFormularioProduto(cadastrando) {
          document.querySelector("#loteEntrada").hidden = !cadastrando;
          document.querySelector("#estoqueProduto").readOnly = true;
          atualizarEstoqueDoLote();
        }

        temLoteProduto.addEventListener("change", function () {
          document.querySelector("#camposLoteProduto").hidden = !temLoteProduto.checked;
          atualizarEstoqueDoLote();
        });
        loteQuantidadeProduto.addEventListener("input", atualizarEstoqueDoLote);

        // le o lote do formulario; null se nao marcou o lote ou se esta alterando
        function lerLoteProduto() {
          if (document.querySelector("#idProduto").value != "" || !temLoteProduto.checked) {
            return null;
          }
          return {
            codigoLote: document.querySelector("#loteCodigoProduto").value.trim(),
            quantidade: loteQuantidadeProduto.value,
            dataFabricacao: document.querySelector("#loteFabricacaoProduto").value,
            dataValidade: document.querySelector("#loteValidadeProduto").value,
          };
        }

        function limparLoteProduto() {
          temLoteProduto.checked = false;
          document.querySelector("#camposLoteProduto").hidden = true;
          document.querySelector("#loteCodigoProduto").value = "";
          loteQuantidadeProduto.value = "";
          document.querySelector("#loteFabricacaoProduto").value = "";
          document.querySelector("#loteFabricacaoProduto").max = hojeMais(0);
          document.querySelector("#loteValidadeProduto").value = "";
        }

        async function gravarProduto() {
          var id = document.querySelector("#idProduto");
          var nome = document.querySelector("#nomeProduto");
          var categoria = document.querySelector("#categoriaProduto");
          var marca = document.querySelector("#marcaProduto");
          var preco = document.querySelector("#precoProduto");
          var estoque = document.querySelector("#estoqueProduto");
          var validade = document.querySelector("#validadeProduto");
          var descricao = document.querySelector("#descProduto");
          var lote = lerLoteProduto();

          if (
            lote &&
            (lote.codigoLote == "" || lote.quantidade == "" ||
              lote.dataFabricacao == "" || lote.dataValidade == "")
          ) {
            alert("Preencha todos os campos do lote de entrada!");
            return;
          }

          if (
            nome.value != "" &&
            categoria.value != "" &&
            marca.value != "" &&
            preco.value != "" &&
            estoque.value != ""
          ) {
            // monta o objeto que sera enviado ao backend
            var obj = {
              id: id.value,
              nome: nome.value,
              categoria: categoria.value,
              marca: marca.value,
              preco: preco.value,
              estoque: estoque.value,
              validade: validade.value,
              descricao: descricao.value,
            };
            // produto que chegou: o servidor grava o produto e o lote juntos
            if (lote) obj.lote = lote;

            // se tem id preenchido estamos alterando, senao cadastrando
            var url =
              id.value == "" ? "/produto/cadastrar" : "/produto/alterar";

            try {
              var corpoResposta = await requisicaoJson(url, {
                method: "POST",
                body: JSON.stringify(obj),
                headers: { "Content-Type": "application/json" },
              });
              if (!corpoResposta.ok) {
                throw new Error(corpoResposta.erro || "O servidor não gravou o produto.");
              }
              alert("Produto gravado com sucesso!");
              limparFormulario();
              await carregarListas();
            } catch (erro) {
              alert("Erro ao gravar o produto: " + erro.message);
            }
          } else {
            alert("Preencha corretamente todos os campos obrigatorios!");
          }
        }

        // ──────────────────────────────────────────────
        // PRODUTOS - LIMPAR O FORMULARIO
        // ──────────────────────────────────────────────
        document
          .querySelector("#btnLimpar")
          .addEventListener("click", limparFormulario);

        function limparFormulario() {
          document.querySelector("#idProduto").value = "";
          document.querySelector("#nomeProduto").value = "";
          document.querySelector("#categoriaProduto").value = "";
          document.querySelector("#marcaProduto").value = "";
          document.querySelector("#precoProduto").value = "";
          document.querySelector("#estoqueProduto").value = "";
          document.querySelector("#validadeProduto").value = "";
          document.querySelector("#descProduto").value = "";
          document.querySelector("#tituloForm").textContent =
            "Cadastrar Produto";
          document.querySelector("#feedbackBuscaProduto").hidden = true;
          limparLoteProduto();
          modoFormularioProduto(true);
        }

        // ──────────────────────────────────────────────
        // PRODUTOS - EDITAR (preenche o formulario)
        // ──────────────────────────────────────────────
        function editarProduto() {
          document.querySelector("#idProduto").value = this.dataset.id;
          document.querySelector("#nomeProduto").value = this.dataset.nome;
          document.querySelector("#categoriaProduto").value =
            this.dataset.categoria;
          document.querySelector("#marcaProduto").value = this.dataset.marca;
          document.querySelector("#precoProduto").value = this.dataset.preco;
          document.querySelector("#estoqueProduto").value =
            this.dataset.estoque;
          document.querySelector("#validadeProduto").value =
            this.dataset.validade || "";
          document.querySelector("#descProduto").value = this.dataset.descricao;
          document.querySelector("#tituloForm").textContent =
            "Alterar Produto #" + this.dataset.id;
          modoFormularioProduto(false);

          document
            .querySelector("#nomeProduto")
            .scrollIntoView({ behavior: "smooth" });
        }

        listaProdutos.addEventListener("click", function (evento) {
          var botaoEditar = evento.target.closest(".btnEditar");
          var botaoExcluir = evento.target.closest(".btnExcluir");
          if (botaoEditar) {
            // a mensagem da busca por ID nao vale para o produto da tabela
            document.querySelector("#feedbackBuscaProduto").hidden = true;
            editarProduto.call(botaoEditar);
          }
          if (botaoExcluir) excluirProduto.call(botaoExcluir);
        });

        // ──────────────────────────────────────────────
        // PRODUTOS - EXCLUIR
        // ──────────────────────────────────────────────
        async function excluirProduto() {
          var id = this.dataset.id;

          if (confirm("Deseja realmente excluir este produto?")) {
            try {
              var corpoResposta = await requisicaoJson(
                "/produto/excluir/" + encodeURIComponent(id),
                { method: "DELETE" },
              );
              if (!corpoResposta.ok) {
                throw new Error(
                  corpoResposta.erro || "O servidor não excluiu o produto.",
                );
              }
              await carregarListas();
            } catch (erro) {
              alert("Erro ao excluir o produto: " + erro.message);
            }
          }
        }

        // ──────────────────────────────────────────────
        // CATEGORIAS - GRAVAR
        // ──────────────────────────────────────────────
        document
          .querySelector("#btnGravarCategoria")
          .addEventListener("click", gravarCategoria);

        async function gravarCategoria() {
          var id = document.querySelector("#idCategoria");
          var nome = document.querySelector("#nomeCategoria");
          var descricao = document.querySelector("#descCategoria");

          if (nome.value.trim() === "") {
            alert("Informe o nome da categoria!");
            return;
          }

          try {
            var corpoResposta = await requisicaoJson(
              id.value ? "/categoria/alterar" : "/categoria/cadastrar",
              {
                method: "POST",
                body: JSON.stringify({
                  id: id.value,
                  nome: nome.value.trim(),
                  descricao: descricao.value.trim(),
                }),
                headers: { "Content-Type": "application/json" },
              },
            );
            if (!corpoResposta.ok) {
              throw new Error(corpoResposta.erro || "O servidor não gravou a categoria.");
            }
            limparFormularioCategoria();
            await carregarListas();
          } catch (erro) {
            alert("Erro ao gravar a categoria: " + erro.message);
          }
        }

        function limparFormularioCategoria() {
          document.querySelector("#idCategoria").value = "";
          document.querySelector("#nomeCategoria").value = "";
          document.querySelector("#descCategoria").value = "";
          document.querySelector("#btnGravarCategoria").innerHTML =
            '<i class="fa-solid fa-floppy-disk"></i> Salvar Categoria';
        }

        function editarCategoria(botao) {
          document.querySelector("#idCategoria").value = botao.dataset.id;
          document.querySelector("#nomeCategoria").value = botao.dataset.nome;
          document.querySelector("#descCategoria").value =
            botao.dataset.descricao;
          document.querySelector("#btnGravarCategoria").innerHTML =
            '<i class="fa-solid fa-floppy-disk"></i> Atualizar Categoria';
          document
            .querySelector("#nomeCategoria")
            .scrollIntoView({ behavior: "smooth" });
        }

        // ──────────────────────────────────────────────
        // CATEGORIAS - EXCLUIR
        // ──────────────────────────────────────────────
        async function excluirCategoria() {
          var id = this.dataset.id;

          if (confirm("Deseja realmente excluir esta categoria?")) {
            try {
              var corpoResposta = await requisicaoJson(
                "/categoria/excluir/" + encodeURIComponent(id),
                { method: "DELETE" },
              );
              if (!corpoResposta.ok) {
                throw new Error(
                  corpoResposta.erro ||
                    "Verifique se existe produto usando esta categoria.",
                );
              }
              await carregarListas();
            } catch (erro) {
              alert("Erro ao excluir categoria: " + erro.message);
            }
          }
        }

        listaCategorias.addEventListener("click", function (evento) {
          var botaoEditar = evento.target.closest(".btnEditarCategoria");
          var botaoExcluir = evento.target.closest(".btnExcluirCategoria");
          if (botaoEditar) editarCategoria(botaoEditar);
          if (botaoExcluir) excluirCategoria.call(botaoExcluir);
        });

        // ──────────────────────────────────────────────
        // MARCAS - GRAVAR
        // ──────────────────────────────────────────────
        document
          .querySelector("#btnGravarMarca")
          .addEventListener("click", gravarMarca);

        async function gravarMarca() {
          var id = document.querySelector("#idMarca");
          var nome = document.querySelector("#nomeMarca");

          if (nome.value.trim() === "") {
            alert("Informe o nome da marca!");
            return;
          }

          try {
            var corpoResposta = await requisicaoJson(
              id.value ? "/marca/alterar" : "/marca/cadastrar",
              {
                method: "POST",
                body: JSON.stringify({ id: id.value, nome: nome.value.trim() }),
                headers: { "Content-Type": "application/json" },
              },
            );
            if (!corpoResposta.ok) {
              throw new Error(corpoResposta.erro || "O servidor não gravou a marca.");
            }
            limparFormularioMarca();
            await carregarListas();
          } catch (erro) {
            alert("Erro ao gravar a marca: " + erro.message);
          }
        }

        function limparFormularioMarca() {
          document.querySelector("#idMarca").value = "";
          document.querySelector("#nomeMarca").value = "";
          document.querySelector("#btnGravarMarca").innerHTML =
            '<i class="fa-solid fa-floppy-disk"></i> Salvar Marca';
        }

        function editarMarca(botao) {
          document.querySelector("#idMarca").value = botao.dataset.id;
          document.querySelector("#nomeMarca").value = botao.dataset.nome;
          document.querySelector("#btnGravarMarca").innerHTML =
            '<i class="fa-solid fa-floppy-disk"></i> Atualizar Marca';
          document
            .querySelector("#nomeMarca")
            .scrollIntoView({ behavior: "smooth" });
        }

        // ──────────────────────────────────────────────
        // MARCAS - EXCLUIR
        // ──────────────────────────────────────────────
        async function excluirMarca() {
          var id = this.dataset.id;

          if (confirm("Deseja realmente excluir esta marca?")) {
            try {
              var corpoResposta = await requisicaoJson(
                "/marca/excluir/" + encodeURIComponent(id),
                { method: "DELETE" },
              );
              if (!corpoResposta.ok) {
                throw new Error(
                  corpoResposta.erro ||
                    "Verifique se existe produto usando esta marca.",
                );
              }
              await carregarListas();
            } catch (erro) {
              alert("Erro ao excluir a marca: " + erro.message);
            }
          }
        }

        listaMarcas.addEventListener("click", function (evento) {
          var botaoEditar = evento.target.closest(".btnEditarMarca");
          var botaoExcluir = evento.target.closest(".btnExcluirMarca");
          if (botaoEditar) editarMarca(botaoEditar);
          if (botaoExcluir) excluirMarca.call(botaoExcluir);
        });

        // ──────────────────────────────────────────────
        // MASCARAS DE CPF E TELEFONE (as mesmas do cadastro do site,
        // cadastro.js). So formatam a digitacao e limitam os numeros;
        // quem confere se o CPF/telefone e valido e o model no servidor
        // ──────────────────────────────────────────────
        function mascaraCpf(input) {
          var v = input.value.replace(/\D/g, "").slice(0, 11);
          v = v.replace(/(\d{3})(\d)/, "$1.$2");
          v = v.replace(/(\d{3})(\d)/, "$1.$2");
          v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
          input.value = v;
        }

        // fixo: (99)9999-9999 (10 digitos) / celular: (99)99999-9999 (11 digitos)
        function mascaraTelefone(input) {
          var v = input.value.replace(/\D/g, "").slice(0, 11);
          if (v.length > 10) {
            v = v.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1)$2-$3");
          } else {
            v = v.replace(/^(\d{2})(\d)/, "($1)$2");
            v = v.replace(/(\d{4})(\d)/, "$1-$2");
          }
          input.value = v;
        }

        ["#socioCpf", "#fornCpfResponsavel"].forEach(function (seletor) {
          document.querySelector(seletor).addEventListener("input", function () {
            mascaraCpf(this);
          });
        });
        ["#socioCelular", "#socioTelefone", "#fornTelefone", "#fornCelular"].forEach(function (seletor) {
          document.querySelector(seletor).addEventListener("input", function () {
            mascaraTelefone(this);
          });
        });

        // ──────────────────────────────────────────────
        // SOCIOS (dados em CLIENTE + datas em SOCIO)
        // ──────────────────────────────────────────────
        var sociosPorId = {};

        var camposSocio = {
          nomeCliente: "#socioNome",
          dataNascimento: "#socioNascimento",
          cpfCliente: "#socioCpf",
          rgCliente: "#socioRg",
          emailCliente: "#socioEmail",
          telefone: "#socioCelular",
          telComercial: "#socioTelefone",
          cep: "#socioCep",
          cidade: "#socioCidade",
          estado: "#socioEstado",
          bairro: "#socioBairro",
          numero: "#socioNumero",
          complemento: "#socioComplemento",
          dataAdesao: "#socioAdesao",
          dataVencimento: "#socioVencimento",
        };

        function renderizarSocios(socios) {
          sociosPorId = {};
          listaSocios.replaceChildren();
          if (socios.length === 0) {
            linhaVazia(listaSocios, 7, "Nenhum sócio cadastrado ainda.");
          }
          socios.forEach(function (socio) {
            sociosPorId[socio.id] = socio;
            var linha = document.createElement("tr");
            linha.append(
              criarCelula(socio.nomeCliente),
              criarCelula(formatarCpf(socio.cpfCliente)),
              criarCelula(socio.emailCliente),
              criarCelula(socio.telefone),
              criarCelula(
                socio.cidade ? socio.cidade + "/" + socio.estado : "",
              ),
              criarCelula(formatarData(socio.dataVencimento)),
            );
            var acoes = document.createElement("td");
            acoes.append(
              criarBotaoAcao(
                "btn-outline btnEditarSocio",
                socio.id,
                "fa-solid fa-pen",
              ),
              criarBotaoAcao(
                "btn-danger btnExcluirSocio",
                socio.id,
                "fa-solid fa-trash",
              ),
            );
            linha.appendChild(acoes);
            listaSocios.appendChild(linha);
          });
          document.querySelector("#totalSocios").textContent = socios.length;
        }

        function limparFormularioSocio() {
          document.querySelector("#idSocio").value = "";
          Object.values(camposSocio).forEach(function (seletor) {
            document.querySelector(seletor).value = "";
          });
          document.querySelector("#socioSenha").value = "";
          document.querySelector("#socioAdesao").value = hojeMais(0);
          document.querySelector("#socioVencimento").value = hojeMais(30);
          document.querySelector("#grupoSenhaSocio").style.display = "";
          document.querySelector("#tituloFormSocio").textContent =
            "Cadastrar Sócio";
        }

        function editarSocio(botao) {
          var socio = sociosPorId[botao.dataset.id];
          if (!socio) return;
          document.querySelector("#idSocio").value = socio.id;
          Object.keys(camposSocio).forEach(function (campo) {
            var valor = socio[campo];
            if (campo === "cpfCliente") valor = formatarCpf(valor);
            document.querySelector(camposSocio[campo]).value =
              valor == null ? "" : valor;
          });
          // a senha nao e alterada por aqui
          document.querySelector("#grupoSenhaSocio").style.display = "none";
          document.querySelector("#tituloFormSocio").textContent =
            "Alterar Sócio";
          document
            .querySelector("#socioNome")
            .scrollIntoView({ behavior: "smooth" });
        }

        async function gravarSocio() {
          var id = document.querySelector("#idSocio").value;
          var dados = {};
          Object.keys(camposSocio).forEach(function (campo) {
            dados[campo] = document.querySelector(camposSocio[campo]).value.trim();
          });
          var senha = document.querySelector("#socioSenha").value;

          // obrigatorios do socio (os outros campos podem ficar vazios)
          var obrigatorios = ["nomeCliente", "dataNascimento", "cpfCliente",
            "emailCliente", "telefone", "dataAdesao", "dataVencimento"];
          var faltando = false;
          for (var i = 0; i < obrigatorios.length; i++) {
            if (dados[obrigatorios[i]] == "") {
              faltando = true;
            }
          }
          if (faltando || (!id && senha === "")) {
            alert("Preencha corretamente todos os campos obrigatorios!");
            return;
          }

          try {
            if (id) {
              dados.id = id;
              var alterouCliente = await enviarJson("/usuario/alterar", dados);
              if (!alterouCliente.ok) {
                //ex.: CPF de outro cliente; nao mexe nas datas do socio
                throw new Error(alterouCliente.erro || "Confira CPF, CEP, UF e as datas informadas.");
              }
              var alterouSocio = await enviarJson("/socio/alterar", {
                id: id,
                dataAdesao: dados.dataAdesao,
                dataVencimento: dados.dataVencimento,
              });
              if (!alterouCliente.ok || !alterouSocio.ok) {
                throw new Error(alterouCliente.erro || alterouSocio.erro || "Confira CPF, CEP, UF e as datas informadas.");
              }
            } else {
              dados.senhaCliente = senha;
              var cliente = await enviarJson("/usuario/cadastrar", dados);
              if (!cliente.ok) {
                throw new Error(cliente.erro || "Confira CPF, CEP, UF e as datas informadas.");
              }
              var socio = await enviarJson("/socio/cadastrar", {
                id: cliente.id,
                dataAdesao: dados.dataAdesao,
                dataVencimento: dados.dataVencimento,
              }).catch(function () {
                return { ok: false };
              });
              if (!socio.ok) {
                // desfaz o cliente criado para nao ficar pela metade
                await requisicaoJson("/usuario/excluir/" + cliente.id, {
                  method: "DELETE",
                }).catch(function () {});
                throw new Error(socio.erro || "Não foi possível gravar as datas do sócio.");
              }
            }
            alert("Sócio gravado com sucesso!");
            limparFormularioSocio();
            await carregarListas();
          } catch (erro) {
            alert("Erro ao gravar o sócio: " + erro.message);
          }
        }

        async function excluirSocio(botao) {
          var id = botao.dataset.id;
          if (!confirm("Deseja realmente excluir este sócio?")) return;

          try {
            // o servidor apaga SOCIO e CLIENTE juntos (bloqueia se houver pedidos)
            var socio = await requisicaoJson(
              "/socio/excluir/" + encodeURIComponent(id),
              { method: "DELETE" },
            );
            if (!socio.ok) {
              throw new Error(socio.erro || "O servidor não excluiu o sócio.");
            }

            alert("Sócio Excluido com Sucesso!!");

            await carregarListas();
          } catch (erro) {
            alert("Erro ao excluir o sócio: " + erro.message);
          }
        }

        document
          .querySelector("#btnGravarSocio")
          .addEventListener("click", gravarSocio);
        document
          .querySelector("#btnLimparSocio")
          .addEventListener("click", limparFormularioSocio);
        listaSocios.addEventListener("click", function (evento) {
          var botaoEditar = evento.target.closest(".btnEditarSocio");
          var botaoExcluir = evento.target.closest(".btnExcluirSocio");
          if (botaoEditar) editarSocio(botaoEditar);
          if (botaoExcluir) excluirSocio(botaoExcluir);
        });
        limparFormularioSocio();

        // ──────────────────────────────────────────────
        // FORNECEDORES
        // ──────────────────────────────────────────────
        var fornecedoresPorId = {};

        var camposFornecedor = {
          nomeFornecedor: "#fornRazao",
          nomeFantasia: "#fornFantasia",
          cnpjFornecedor: "#fornCnpj",
          nomeResponsavel: "#fornResponsavel",
          cpfResponsavel: "#fornCpfResponsavel",
          emailFornecedor: "#fornEmail",
          telefone: "#fornTelefone",
          celular: "#fornCelular",
          cep: "#fornCep",
          cidade: "#fornCidade",
          estado: "#fornEstado",
          bairro: "#fornBairro",
          numero: "#fornNumero",
          formaPagamento: "#fornPagamento",
        };

        var nomesPagamento = {
          debcred: "Cartão",
          ted: "TED",
          pix: "PIX",
          cheque: "Cheque",
        };

        function renderizarFornecedores(fornecedores) {
          fornecedoresPorId = {};
          listaFornecedores.replaceChildren();
          if (fornecedores.length === 0) {
            linhaVazia(
              listaFornecedores,
              7,
              "Nenhum fornecedor cadastrado ainda.",
            );
          }
          fornecedores.forEach(function (fornecedor) {
            fornecedoresPorId[fornecedor.id] = fornecedor;
            var linha = document.createElement("tr");
            linha.append(
              criarCelula(fornecedor.nomeFornecedor),
              criarCelula(fornecedor.nomeFantasia),
              criarCelula(formatarCnpj(fornecedor.cnpjFornecedor)),
              criarCelula(fornecedor.nomeResponsavel),
              criarCelula(fornecedor.telefone),
              criarCelula(
                nomesPagamento[fornecedor.formaPagamento] ||
                  fornecedor.formaPagamento,
              ),
            );
            var acoes = document.createElement("td");
            acoes.append(
              criarBotaoAcao(
                "btn-outline btnEditarFornecedor",
                fornecedor.id,
                "fa-solid fa-pen",
              ),
              criarBotaoAcao(
                "btn-danger btnExcluirFornecedor",
                fornecedor.id,
                "fa-solid fa-trash",
              ),
            );
            linha.appendChild(acoes);
            listaFornecedores.appendChild(linha);
          });
          document.querySelector("#totalFornecedores").textContent =
            fornecedores.length;
        }

        function limparFormularioFornecedor() {
          document.querySelector("#idFornecedor").value = "";
          Object.values(camposFornecedor).forEach(function (seletor) {
            document.querySelector(seletor).value = "";
          });
          document.querySelector("#fornSenha").value = "";
          document.querySelector("#grupoSenhaFornecedor").style.display = "";
          document.querySelector("#tituloFormFornecedor").textContent =
            "Cadastrar Fornecedor";
        }

        function editarFornecedor(botao) {
          var fornecedor = fornecedoresPorId[botao.dataset.id];
          if (!fornecedor) return;
          document.querySelector("#idFornecedor").value = fornecedor.id;
          Object.keys(camposFornecedor).forEach(function (campo) {
            var valor = fornecedor[campo];
            if (campo === "cnpjFornecedor") valor = formatarCnpj(valor);
            if (campo === "cpfResponsavel") valor = formatarCpf(valor);
            document.querySelector(camposFornecedor[campo]).value =
              valor == null ? "" : valor;
          });
          document.querySelector("#grupoSenhaFornecedor").style.display =
            "none";
          document.querySelector("#tituloFormFornecedor").textContent =
            "Alterar Fornecedor";
          document
            .querySelector("#fornRazao")
            .scrollIntoView({ behavior: "smooth" });
        }

        async function gravarFornecedor() {
          var id = document.querySelector("#idFornecedor").value;
          var dados = {};
          Object.keys(camposFornecedor).forEach(function (campo) {
            dados[campo] = document
              .querySelector(camposFornecedor[campo])
              .value.trim();
          });
          var senha = document.querySelector("#fornSenha").value;

          // obrigatorios do fornecedor (os outros campos podem ficar vazios)
          var obrigatorios = ["nomeFornecedor", "cnpjFornecedor",
            "emailFornecedor", "celular", "formaPagamento"];
          var faltando = false;
          for (var i = 0; i < obrigatorios.length; i++) {
            if (dados[obrigatorios[i]] == "") {
              faltando = true;
            }
          }
          if (faltando || (!id && senha === "")) {
            alert("Preencha corretamente todos os campos obrigatorios!");
            return;
          }

          try {
            var resultado;
            if (id) {
              dados.id = id;
              resultado = await enviarJson("/fornecedor/alterar", dados);
            } else {
              dados.senhaFornecedor = senha;
              resultado = await enviarJson("/fornecedor/cadastrar", dados);
            }
            if (!resultado.ok) {
              throw new Error(resultado.erro || "Confira CNPJ, CPF, CEP e UF informados.");
            }
            alert("Fornecedor gravado com sucesso!");
            limparFormularioFornecedor();
            await carregarListas();
          } catch (erro) {
            alert("Erro ao gravar o fornecedor: " + erro.message);
          }
        }

        async function excluirFornecedor(botao) {
          if (!confirm("Deseja realmente excluir este fornecedor?")) return;

          try {
            var resultado = await requisicaoJson(
              "/fornecedor/excluir/" + encodeURIComponent(botao.dataset.id),
              { method: "DELETE" },
            );
            if (!resultado.ok) {
              throw new Error(
                resultado.erro || "O servidor não excluiu o fornecedor.",
              );
            }

            alert("Fornecedor Excluido com Sucesso!");

            await carregarListas();
          } catch (erro) {
            alert("Erro ao excluir o fornecedor: " + erro.message);
          }
        }

        document
          .querySelector("#btnGravarFornecedor")
          .addEventListener("click", gravarFornecedor);
        document
          .querySelector("#btnLimparFornecedor")
          .addEventListener("click", limparFormularioFornecedor);
        listaFornecedores.addEventListener("click", function (evento) {
          var botaoEditar = evento.target.closest(".btnEditarFornecedor");
          var botaoExcluir = evento.target.closest(".btnExcluirFornecedor");
          if (botaoEditar) editarFornecedor(botaoEditar);
          if (botaoExcluir) excluirFornecedor(botaoExcluir);
        });

        // ──────────────────────────────────────────────
        // PEDIDOS DOS SOCIOS
        // ──────────────────────────────────────────────
        var listaPedidos = document.querySelector("#listaPedidos");
        var filtroPedidoSocio = document.querySelector("#filtroPedidoSocio");
        var filtroPedidoStatus = document.querySelector("#filtroPedidoStatus");
        var todosPedidos = [];

        // mesmos valores do enum STATUS_PEDIDO do banco
        var opcoesStatus = [
          "Aguardando Separação",
          "Em Andamento",
          "Aguardando Pagamento",
          "Aguardando Retirada",
          "Em Rota de Entrega",
          "Entregue",
          "Cancelado",
        ];

        filtroPedidoSocio.addEventListener("change", renderizarPedidos);
        filtroPedidoStatus.addEventListener("change", renderizarPedidos);
        listaPedidos.addEventListener("change", mudarStatusPedido);

        function carregarPedidos() {
          fetch("/pedido/listar")
            .then(function (resposta) {
              return resposta.json();
            })
            .then(function (pedidos) {
              todosPedidos = pedidos;
              montarFiltroSocios();
              renderizarPedidos();
            })
            .catch(function () {
              alert("Não foi possível carregar os pedidos.");
            });
        }

        // pedido em aberto = nao esta Entregue nem Cancelado
        function pedidoEmAberto(pedido) {
          return (
            pedido.STATUS_PEDIDO != "Entregue" &&
            pedido.STATUS_PEDIDO != "Cancelado"
          );
        }

        // "2026-10-08 14:05:00" -> "08/10/2026 14:05"
        function formatarDataHora(dataHora) {
          if (!dataHora) return "";
          var partes = dataHora.split(" ");
          var hora = "";
          if (partes.length > 1) {
            hora = " " + partes[1].substring(0, 5);
          }
          return formatarData(partes[0]) + hora;
        }

        // coloca no filtro cada socio que tem pedido (sem repetir)
        function montarFiltroSocios() {
          var escolhido = filtroPedidoSocio.value;
          filtroPedidoSocio.innerHTML =
            '<option value="">Todos os sócios</option>';

          var jaIncluidos = [];
          for (var i = 0; i < todosPedidos.length; i++) {
            var pedido = todosPedidos[i];
            if (!jaIncluidos.includes(pedido.ID_CLIENTE)) {
              jaIncluidos.push(pedido.ID_CLIENTE);
              var opcao = document.createElement("option");
              opcao.value = pedido.ID_CLIENTE;
              opcao.textContent = pedido.NOME_CLIENTE;
              filtroPedidoSocio.appendChild(opcao);
            }
          }

          // mantem o socio que estava escolhido (se ele ainda tiver pedidos)
          filtroPedidoSocio.value = escolhido;
          if (filtroPedidoSocio.selectedIndex == -1) {
            filtroPedidoSocio.value = "";
          }
        }

        function renderizarPedidos() {
          var socio = filtroPedidoSocio.value;
          var situacao = filtroPedidoStatus.value;
          var totalAbertos = 0;
          listaPedidos.innerHTML = "";

          for (var i = 0; i < todosPedidos.length; i++) {
            var pedido = todosPedidos[i];
            if (pedidoEmAberto(pedido)) {
              totalAbertos++;
            }

            var mostrar = true;
            if (socio != "" && pedido.ID_CLIENTE != socio) {
              mostrar = false;
            }
            if (situacao == "abertos" && !pedidoEmAberto(pedido)) {
              mostrar = false;
            }
            if (
              situacao != "abertos" &&
              situacao != "" &&
              pedido.STATUS_PEDIDO != situacao
            ) {
              mostrar = false;
            }

            if (mostrar) {
              listaPedidos.appendChild(criarLinhaPedido(pedido));
            }
          }

          if (listaPedidos.children.length == 0) {
            linhaVazia(listaPedidos, 7, "Nenhum pedido encontrado.");
          }
          document.querySelector("#totalPedidosAbertos").textContent =
            totalAbertos;
        }

        function criarLinhaPedido(pedido) {
          var linha = document.createElement("tr");
          linha.appendChild(criarCelula(pedido.ID_PEDIDO));
          linha.appendChild(criarCelula(formatarDataHora(pedido.DATA_PEDIDO)));
          linha.appendChild(criarCelula(pedido.NOME_CLIENTE));

          // itens: "2x Picanha (lote L1116-PIC)" e, embaixo, a observacao do cliente (se tiver)
          var celulaItens = document.createElement("td");
          var lista = document.createElement("ul");
          lista.className = "itens-pedido";
          for (var i = 0; i < pedido.ITENS.length; i++) {
            var item = document.createElement("li");
            item.textContent =
              pedido.ITENS[i].QNT_PEDIDO + "x " + pedido.ITENS[i].NOME_PRODUTO;
            if (pedido.ITENS[i].LOTES) {
              item.textContent += " (lote " + pedido.ITENS[i].LOTES + ")";
            }
            if (pedido.ITENS[i].OBSERVACAO_PEDIDO) {
              var observacao = document.createElement("span");
              observacao.className = "obs-item";
              observacao.textContent = "Obs.: " + pedido.ITENS[i].OBSERVACAO_PEDIDO;
              item.appendChild(observacao);
            }
            lista.appendChild(item);
          }
          celulaItens.appendChild(lista);
          linha.appendChild(celulaItens);

          var valor = Number(pedido.VALOR_PEDIDO).toFixed(2).replace(".", ",");
          linha.appendChild(criarCelula("R$ " + valor));
          linha.appendChild(criarCelula(pedido.TIPO_PEDIDO));

          // status: pedido em aberto pode mudar; encerrado mostra so o selo
          var celulaStatus = document.createElement("td");
          if (pedidoEmAberto(pedido)) {
            var select = document.createElement("select");
            select.className = "select-status";
            select.dataset.id = pedido.ID_PEDIDO;
            select.dataset.atual = pedido.STATUS_PEDIDO;
            for (var j = 0; j < opcoesStatus.length; j++) {
              var opcao = document.createElement("option");
              opcao.value = opcoesStatus[j];
              opcao.textContent = opcoesStatus[j];
              select.appendChild(opcao);
            }
            select.value = pedido.STATUS_PEDIDO;
            celulaStatus.appendChild(select);
          } else {
            var selo = document.createElement("span");
            if (pedido.STATUS_PEDIDO == "Entregue") {
              selo.className = "badge badge-ativo";
            } else {
              selo.className = "badge badge-inativo";
            }
            selo.textContent = pedido.STATUS_PEDIDO;
            celulaStatus.appendChild(selo);
          }
          linha.appendChild(celulaStatus);

          return linha;
        }

        function mudarStatusPedido(evento) {
          var select = evento.target;
          if (!select.classList.contains("select-status")) return;

          var novoStatus = select.value;
          var mensagem =
            "Mudar o pedido nº " + select.dataset.id + ' para "' + novoStatus + '"?';
          if (novoStatus == "Entregue" || novoStatus == "Cancelado") {
            mensagem += "\nDepois disso o status não poderá mais ser alterado.";
          }
          if (novoStatus == "Cancelado") {
            mensagem += "\nAs quantidades dos itens voltam para o estoque.";
          }
          if (!confirm(mensagem)) {
            select.value = select.dataset.atual;
            return;
          }

          var obj = {
            id: select.dataset.id,
            status: novoStatus,
          };

          fetch("/pedido/status", {
            method: "POST",
            body: JSON.stringify(obj),
            headers: {
              "Content-Type": "application/json",
            },
          })
            .then(function (resposta) {
              return resposta.json();
            })
            .then(function (CorpoResposta) {
              if (CorpoResposta.ok) {
                alert("Status do pedido alterado com sucesso!");
                // recarrega tudo: pedidos e o estoque dos produtos (cancelamento)
                carregarListas();
              } else {
                alert(
                  "Erro ao alterar o status: " +
                    (CorpoResposta.erro || "tente novamente."),
                );
                select.value = select.dataset.atual;
              }
            })
            .catch(function () {
              alert("Não foi possível alterar o status. Tente novamente.");
              select.value = select.dataset.atual;
            });
        }

        // ──────────────────────────────────────────────
        // ESTOQUE - FUNCOES COMUNS
        // ──────────────────────────────────────────────
        function formatarMoeda(valor) {
          return "R$ " + Number(valor || 0).toFixed(2).replace(".", ",");
        }

        // admin que fez login em /adm (gravado pelo adm.js)
        function admLogado() {
          try {
            var adm = JSON.parse(localStorage.getItem("adm_corte_fino"));
            return adm && adm.id ? adm : null;
          } catch (erro) {
            return null;
          }
        }

        function exigirAdm() {
          var adm = admLogado();
          if (!adm) {
            alert("Entre como administrador (página /adm) para registrar esta operação.");
          }
          return adm;
        }

        // preenche um select mantendo a opcao que ja estava escolhida
        function preencherSelect(select, textoVazio, itens, valor, texto) {
          var escolhido = select.value;
          select.replaceChildren(new Option(textoVazio, ""));
          itens.forEach(function (item) {
            select.add(new Option(texto(item), valor(item)));
          });
          select.value = escolhido;
          if (select.selectedIndex == -1) select.value = "";
        }

        function nomeFornecedor(fornecedor) {
          return fornecedor.nomeFantasia
            ? fornecedor.nomeFantasia + " (" + fornecedor.nomeFornecedor + ")"
            : fornecedor.nomeFornecedor;
        }

        function preencherSelectsEstoque() {
          var idFornecedor = function (f) { return f.id; };
          preencherSelect(document.querySelector("#compraFornecedor"), "Selecione...",
            cache.fornecedores, idFornecedor, nomeFornecedor);
          preencherSelect(document.querySelector("#filtroCompraFornecedor"), "Todos os fornecedores",
            cache.fornecedores, idFornecedor, nomeFornecedor);
          preencherSelect(document.querySelector("#relatorioFornecedor"), "Todos",
            cache.fornecedores, idFornecedor, nomeFornecedor);
          preencherSelect(document.querySelector("#relatorioCategoria"), "Todas",
            cache.categorias, function (c) { return c.id; }, function (c) { return c.nomeCategoria; });
          preencherSelect(document.querySelector("#relatorioMarca"), "Todas",
            cache.marcas, function (m) { return m.id; }, function (m) { return m.nomeMarca; });
          document.querySelectorAll("#itensCompra .compra-produto").forEach(function (select) {
            preencherSelectProduto(select);
          });
        }

        // recarrega as listas das telas de compras, promocoes e descartes
        function carregarEstoque() {
          carregarCompras();
          buscarProximosVencimento();
          carregarPromocoesAtivas();
          carregarVencidos();
          carregarDescartes();
        }

        // monta "?a=1&b=2" so com os filtros preenchidos
        function montarQuery(filtros) {
          var parametros = new URLSearchParams();
          Object.keys(filtros).forEach(function (chave) {
            if (filtros[chave] !== "" && filtros[chave] != null) {
              parametros.append(chave, filtros[chave]);
            }
          });
          var texto = parametros.toString();
          return texto ? "?" + texto : "";
        }

        // ──────────────────────────────────────────────
        // COMPRAS - ITENS DO FORMULARIO
        // ──────────────────────────────────────────────
        var itensCompra = document.querySelector("#itensCompra");

        function preencherSelectProduto(select) {
          preencherSelect(select, "Selecione...", cache.produtos,
            function (p) { return p.ID_PRODUTO; },
            function (p) { return p.NOME_PRODUTO + " — " + p.NOME_MARCA; });
        }

        function criarCampo(tipo, classe, atributos) {
          var campo = document.createElement("input");
          campo.type = tipo;
          campo.className = classe;
          Object.keys(atributos || {}).forEach(function (chave) {
            campo.setAttribute(chave, atributos[chave]);
          });
          var celula = document.createElement("td");
          celula.appendChild(campo);
          return celula;
        }

        function adicionarItemCompra() {
          var linha = document.createElement("tr");

          var celulaProduto = document.createElement("td");
          var produto = document.createElement("select");
          produto.className = "compra-produto";
          preencherSelectProduto(produto);
          celulaProduto.appendChild(produto);

          var remover = criarBotaoAcao("btn-danger btnRemoverItemCompra", "", "fa-solid fa-xmark");
          remover.title = "Remover produto";
          var celulaRemover = document.createElement("td");
          celulaRemover.appendChild(remover);

          linha.append(
            celulaProduto,
            criarCampo("number", "compra-quantidade", { min: "1", step: "1", placeholder: "0" }),
            criarCampo("number", "compra-preco", { min: "0", step: "0.01", placeholder: "0.00" }),
            criarCampo("text", "compra-lote", { maxlength: "20", placeholder: "Ex: L2026-11" }),
            criarCampo("date", "compra-fabricacao", { max: hojeMais(0) }),
            criarCampo("date", "compra-validade", { min: hojeMais(0) }),
            celulaRemover,
          );
          itensCompra.appendChild(linha);
          atualizarTotalCompra();
        }

        function atualizarTotalCompra() {
          var total = 0;
          itensCompra.querySelectorAll("tr").forEach(function (linha) {
            var quantidade = Number(linha.querySelector(".compra-quantidade").value) || 0;
            var preco = Number(linha.querySelector(".compra-preco").value) || 0;
            total += quantidade * preco;
          });
          document.querySelector("#totalCompra").textContent = formatarMoeda(total);
        }

        function limparCompra() {
          document.querySelector("#compraFornecedor").value = "";
          itensCompra.replaceChildren();
          adicionarItemCompra();
        }

        itensCompra.addEventListener("input", atualizarTotalCompra);
        itensCompra.addEventListener("click", function (evento) {
          var botao = evento.target.closest(".btnRemoverItemCompra");
          if (!botao) return;
          botao.closest("tr").remove();
          if (itensCompra.children.length == 0) adicionarItemCompra();
          atualizarTotalCompra();
        });

        document.querySelector("#btnAdicionarItemCompra").addEventListener("click", adicionarItemCompra);
        document.querySelector("#btnLimparCompra").addEventListener("click", limparCompra);
        document.querySelector("#btnRegistrarCompra").addEventListener("click", registrarCompra);

        // ──────────────────────────────────────────────
        // COMPRAS - REGISTRAR
        // ──────────────────────────────────────────────
        async function registrarCompra() {
          var adm = exigirAdm();
          if (!adm) return;

          var idFornecedor = document.querySelector("#compraFornecedor").value;
          if (idFornecedor == "") {
            alert("Selecione o fornecedor.");
            return;
          }

          var itens = [];
          var incompleto = false;
          itensCompra.querySelectorAll("tr").forEach(function (linha) {
            var item = {
              idProduto: linha.querySelector(".compra-produto").value,
              quantidade: linha.querySelector(".compra-quantidade").value,
              precoCompra: linha.querySelector(".compra-preco").value,
              codigoLote: linha.querySelector(".compra-lote").value.trim(),
              dataFabricacao: linha.querySelector(".compra-fabricacao").value,
              dataValidade: linha.querySelector(".compra-validade").value,
            };
            Object.keys(item).forEach(function (campo) {
              if (item[campo] === "") incompleto = true;
            });
            itens.push(item);
          });
          if (incompleto) {
            alert("Preencha todos os campos de cada produto da compra.");
            return;
          }

          try {
            var resposta = await enviarJson("/compra/cadastrar", {
              idFornecedor: idFornecedor,
              idAdm: adm.id,
              itens: itens,
            });
            if (!resposta.ok) {
              throw new Error(resposta.erro || "O servidor não registrou a compra.");
            }
            alert("Compra nº " + resposta.idCompra + " registrada! O estoque foi atualizado.");
            limparCompra();
            await carregarListas();
          } catch (erro) {
            alert("Erro ao registrar a compra: " + erro.message);
          }
        }

        // ──────────────────────────────────────────────
        // COMPRAS - HISTORICO
        // ──────────────────────────────────────────────
        var listaCompras = document.querySelector("#listaCompras");
        document.querySelector("#btnFiltrarCompras").addEventListener("click", carregarCompras);

        function textoItemCompra(item) {
          return item.QNT_COMPRADA + "x " + item.NOME_PRODUTO + " a " +
            formatarMoeda(item.VALOR_COMPRA) + " · lote " + item.CODIGO_LOTE +
            " · val. " + formatarData(item.DATA_VALIDADE);
        }

        async function carregarCompras() {
          var query = montarQuery({
            idFornecedor: document.querySelector("#filtroCompraFornecedor").value,
            dataInicio: document.querySelector("#filtroCompraInicio").value,
            dataFim: document.querySelector("#filtroCompraFim").value,
          });
          try {
            var resposta = await requisicaoJson("/compra/listar" + query);
            if (!resposta.ok) throw new Error(resposta.erro);
            listaCompras.replaceChildren();
            if (resposta.compras.length == 0) {
              linhaVazia(listaCompras, 6, "Nenhuma compra encontrada.");
            }
            resposta.compras.forEach(function (compra) {
              var linha = document.createElement("tr");
              var celulaItens = document.createElement("td");
              var lista = document.createElement("ul");
              lista.className = "itens-pedido";
              compra.ITENS.forEach(function (item) {
                var li = document.createElement("li");
                li.textContent = textoItemCompra(item);
                lista.appendChild(li);
              });
              celulaItens.appendChild(lista);
              linha.append(
                criarCelula(compra.ID_COMPRA),
                criarCelula(formatarDataHora(compra.DATA_COMPRA)),
                criarCelula(compra.NOME_FANTASIA || compra.NOME_FORNECEDOR),
                celulaItens,
                criarCelula(formatarMoeda(compra.VALOR_TOTAL)),
                criarCelula(compra.NOME_ADM),
              );
              listaCompras.appendChild(linha);
            });
          } catch (erro) {
            alert("Erro ao carregar as compras: " + erro.message);
          }
        }

        // ──────────────────────────────────────────────
        // PROMOCOES - PRODUTOS PROXIMOS DO VENCIMENTO
        // ──────────────────────────────────────────────
        var listaProximosVencimento = document.querySelector("#listaProximosVencimento");
        document.querySelector("#btnBuscarVencimento").addEventListener("click", buscarProximosVencimento);
        listaProximosVencimento.addEventListener("change", atualizarSelecaoPromocao);

        async function buscarProximosVencimento() {
          var dias = document.querySelector("#diasVencimento").value;
          try {
            var resposta = await requisicaoJson(
              "/promocao/proximos-vencimento" + montarQuery({ dias: dias }),
            );
            if (!resposta.ok) throw new Error(resposta.erro);
            listaProximosVencimento.replaceChildren();
            if (resposta.lotes.length == 0) {
              linhaVazia(listaProximosVencimento, 8,
                "Nenhum lote vence nos próximos " + resposta.dias + " dia(s).");
            }
            resposta.lotes.forEach(function (lote) {
              var linha = document.createElement("tr");

              var celulaMarcar = document.createElement("td");
              var marcar = document.createElement("input");
              marcar.type = "checkbox";
              marcar.className = "marcar-promocao";
              marcar.value = lote.ID_LOTE;
              marcar.dataset.nome = lote.NOME_PRODUTO + " (lote " + lote.CODIGO_LOTE + ")";
              //lote que ja esta em promocao nao pode entrar em outra no mesmo periodo
              marcar.disabled = lote.EM_PROMOCAO == 1;
              celulaMarcar.appendChild(marcar);

              var celulaPromocao = document.createElement("td");
              var selo = document.createElement("span");
              selo.className = lote.EM_PROMOCAO == 1 ? "badge badge-ativo" : "badge badge-inativo";
              selo.textContent = lote.EM_PROMOCAO == 1 ? "Já em promoção" : "Sem promoção";
              celulaPromocao.appendChild(selo);

              linha.append(
                celulaMarcar,
                criarCelula(lote.NOME_PRODUTO),
                criarCelula(lote.CODIGO_LOTE),
                criarCelula(formatarData(lote.DATA_VALIDADE)),
                criarCelula(lote.DIAS_RESTANTES == 0 ? "hoje" : lote.DIAS_RESTANTES + " dia(s)"),
                criarCelula(lote.QNT_LOTE),
                criarCelula(formatarMoeda(lote.PRECO_VENDA)),
                celulaPromocao,
              );
              listaProximosVencimento.appendChild(linha);
            });
            atualizarSelecaoPromocao();
          } catch (erro) {
            alert("Erro ao buscar produtos próximos do vencimento: " + erro.message);
          }
        }

        // lotes marcados: a promocao vale para as unidades desses lotes
        function lotesMarcados() {
          var marcados = {};
          listaProximosVencimento.querySelectorAll(".marcar-promocao:checked").forEach(function (caixa) {
            marcados[caixa.value] = caixa.dataset.nome;
          });
          return marcados;
        }

        function atualizarSelecaoPromocao() {
          var nomes = Object.values(lotesMarcados());
          document.querySelector("#produtosSelecionadosPromocao").textContent =
            nomes.length ? nomes.join(", ") : "nenhum";
        }

        // ──────────────────────────────────────────────
        // PROMOCOES - DEFINIR
        // ──────────────────────────────────────────────
        var promocaoTipo = document.querySelector("#promocaoTipo");
        promocaoTipo.addEventListener("change", function () {
          document.querySelector("#rotuloPromocaoValor").textContent =
            promocaoTipo.value == "percentual" ? "Desconto (%) *" : "Preço promocional (R$) *";
          document.querySelector("#promocaoValor").placeholder =
            promocaoTipo.value == "percentual" ? "Ex: 20" : "Ex: 69.90";
        });
        document.querySelector("#btnSalvarPromocao").addEventListener("click", salvarPromocao);

        function limparPromocao() {
          promocaoTipo.value = "percentual";
          promocaoTipo.dispatchEvent(new Event("change"));
          document.querySelector("#promocaoValor").value = "";
          document.querySelector("#promocaoInicio").value = hojeMais(0);
          document.querySelector("#promocaoFim").value = hojeMais(7);
        }

        async function salvarPromocao() {
          var ids = Object.keys(lotesMarcados());
          var valor = document.querySelector("#promocaoValor").value;
          var dataInicio = document.querySelector("#promocaoInicio").value;
          var dataFim = document.querySelector("#promocaoFim").value;

          if (ids.length == 0) {
            alert("Marque pelo menos um lote na lista de próximos do vencimento.");
            return;
          }
          if (valor == "" || dataInicio == "" || dataFim == "") {
            alert("Preencha o desconto e as datas de início e fim.");
            return;
          }

          try {
            var resposta = await enviarJson("/promocao/cadastrar", {
              idsLotes: ids,
              tipo: promocaoTipo.value,
              valor: valor,
              dataInicio: dataInicio,
              dataFim: dataFim,
            });
            if (!resposta.ok) {
              throw new Error(resposta.erro || "O servidor não gravou a promoção.");
            }
            alert("Promoção criada com sucesso!");
            limparPromocao();
            buscarProximosVencimento();
            carregarPromocoesAtivas();
          } catch (erro) {
            alert("Erro ao salvar a promoção: " + erro.message);
          }
        }

        // ──────────────────────────────────────────────
        // PROMOCOES - ATIVAS E ENCERRAR
        // ──────────────────────────────────────────────
        var listaPromocoesAtivas = document.querySelector("#listaPromocoesAtivas");

        async function carregarPromocoesAtivas() {
          try {
            var resposta = await requisicaoJson("/promocao/ativas");
            listaPromocoesAtivas.replaceChildren();
            if (resposta.promocoes.length == 0) {
              linhaVazia(listaPromocoesAtivas, 6, "Nenhuma promoção ativa.");
            }
            resposta.promocoes.forEach(function (promocao) {
              var linha = document.createElement("tr");

              var celulaProdutos = document.createElement("td");
              var lista = document.createElement("ul");
              lista.className = "itens-pedido";
              promocao.LOTES.forEach(function (lote) {
                var li = document.createElement("li");
                li.textContent = lote.NOME_PRODUTO + " · lote " + lote.CODIGO_LOTE + ": " +
                  formatarMoeda(lote.PRECO_VENDA) + " → " + formatarMoeda(lote.PRECO_FINAL);
                lista.appendChild(li);
              });
              celulaProdutos.appendChild(lista);

              var desconto = promocao.PRECO_PROMOCIONAL != null
                ? "Preço fixo " + formatarMoeda(promocao.PRECO_PROMOCIONAL)
                : Number(promocao.DESCONTO_PORC) + "%";

              var celulaSituacao = document.createElement("td");
              var selo = document.createElement("span");
              selo.className = promocao.EM_VIGOR ? "badge badge-ativo" : "badge badge-destaque";
              selo.textContent = promocao.EM_VIGOR ? "Em vigor" : "Agendada";
              celulaSituacao.appendChild(selo);

              var celulaAcoes = document.createElement("td");
              var encerrar = criarBotaoAcao("btn-danger btnEncerrarPromocao",
                promocao.ID_PROMOCAO, "fa-solid fa-ban");
              encerrar.title = "Encerrar promoção";
              celulaAcoes.appendChild(encerrar);

              linha.append(
                criarCelula(promocao.ID_PROMOCAO),
                celulaProdutos,
                criarCelula(desconto),
                criarCelula(formatarData(promocao.DATA_INICIO) + " a " + formatarData(promocao.DATA_FIM)),
                celulaSituacao,
                celulaAcoes,
              );
              listaPromocoesAtivas.appendChild(linha);
            });
          } catch (erro) {
            alert("Erro ao carregar as promoções: " + erro.message);
          }
        }

        listaPromocoesAtivas.addEventListener("click", async function (evento) {
          var botao = evento.target.closest(".btnEncerrarPromocao");
          if (!botao) return;
          if (!confirm("Encerrar a promoção nº " + botao.dataset.id + "? Os preços voltam ao normal.")) return;
          try {
            var resposta = await enviarJson("/promocao/encerrar", { id: botao.dataset.id });
            if (!resposta.ok) throw new Error(resposta.erro);
            alert("Promoção encerrada!");
            carregarPromocoesAtivas();
            buscarProximosVencimento();
          } catch (erro) {
            alert("Erro ao encerrar a promoção: " + erro.message);
          }
        });

        // ──────────────────────────────────────────────
        // DESCARTES - VENCIDOS
        // ──────────────────────────────────────────────
        var listaVencidos = document.querySelector("#listaVencidos");

        async function carregarVencidos() {
          try {
            var resposta = await requisicaoJson("/descarte/vencidos");
            listaVencidos.replaceChildren();
            if (resposta.lotes.length == 0) {
              linhaVazia(listaVencidos, 6, "Nenhum produto vencido no estoque.");
            }
            resposta.lotes.forEach(function (lote) {
              var linha = document.createElement("tr");
              var celulaAcoes = document.createElement("td");
              var descartar = criarBotaoAcao("btn-danger btnSelecionarDescarte",
                lote.ID_LOTE, "fa-solid fa-trash-can");
              descartar.title = "Adicionar este lote ao descarte";
              descartar.dataset.texto = lote.NOME_PRODUTO + " · lote " + lote.CODIGO_LOTE;
              descartar.dataset.saldo = lote.QNT_LOTE;
              celulaAcoes.appendChild(descartar);

              linha.append(
                criarCelula(lote.NOME_PRODUTO),
                criarCelula(lote.CODIGO_LOTE),
                criarCelula(formatarData(lote.DATA_VALIDADE)),
                criarCelula(lote.DIAS_VENCIDO + " dia(s)"),
                criarCelula(lote.QNT_LOTE),
                celulaAcoes,
              );
              listaVencidos.appendChild(linha);
            });
          } catch (erro) {
            alert("Erro ao carregar os produtos vencidos: " + erro.message);
          }
        }

        // cada lote clicado entra na lista do descarte (uma linha por lote)
        var itensDescarte = document.querySelector("#itensDescarte");

        listaVencidos.addEventListener("click", function (evento) {
          var botao = evento.target.closest(".btnSelecionarDescarte");
          if (!botao) return;
          var existente = itensDescarte.querySelector('tr[data-id-lote="' + botao.dataset.id + '"]');
          if (!existente) {
            var linha = document.createElement("tr");
            linha.dataset.idLote = botao.dataset.id;
            var remover = criarBotaoAcao("btn-danger btnRemoverItemDescarte", botao.dataset.id, "fa-solid fa-xmark");
            remover.title = "Tirar do descarte";
            var celulaRemover = document.createElement("td");
            celulaRemover.appendChild(remover);
            var celulaQuantidade = criarCampo("number", "descarte-quantidade", {
              min: "1", step: "1", max: botao.dataset.saldo,
            });
            celulaQuantidade.querySelector("input").value = botao.dataset.saldo;
            linha.append(
              criarCelula(botao.dataset.texto),
              criarCelula(botao.dataset.saldo),
              celulaQuantidade,
              celulaRemover,
            );
            itensDescarte.appendChild(linha);
            existente = linha;
          }
          var motivo = document.querySelector("#descarteMotivo");
          if (motivo.value == "") motivo.value = "Produto vencido";
          existente.querySelector(".descarte-quantidade").scrollIntoView({ behavior: "smooth" });
        });

        itensDescarte.addEventListener("click", function (evento) {
          var botao = evento.target.closest(".btnRemoverItemDescarte");
          if (botao) botao.closest("tr").remove();
        });

        // ──────────────────────────────────────────────
        // DESCARTES - REGISTRAR
        // ──────────────────────────────────────────────
        function limparDescarte() {
          itensDescarte.replaceChildren();
          document.querySelector("#descarteMotivo").value = "";
          var data = document.querySelector("#descarteData");
          data.value = hojeMais(0);
          data.max = hojeMais(0);
        }

        document.querySelector("#btnLimparDescarte").addEventListener("click", limparDescarte);
        document.querySelector("#btnRegistrarDescarte").addEventListener("click", registrarDescarte);

        async function registrarDescarte() {
          var adm = exigirAdm();
          if (!adm) return;

          var itens = [];
          itensDescarte.querySelectorAll("tr").forEach(function (linha) {
            itens.push({
              idLote: linha.dataset.idLote,
              quantidade: linha.querySelector(".descarte-quantidade").value,
            });
          });
          var motivo = document.querySelector("#descarteMotivo").value.trim();
          var data = document.querySelector("#descarteData").value;

          if (itens.length == 0) {
            alert("Adicione pelo menos um lote da lista de produtos vencidos.");
            return;
          }
          var semQuantidade = itens.some(function (item) { return item.quantidade == ""; });
          if (semQuantidade || motivo == "" || data == "") {
            alert("Preencha a quantidade de cada lote, o motivo e a data do descarte.");
            return;
          }

          try {
            var resposta = await enviarJson("/descarte/cadastrar", {
              itens: itens,
              idAdm: adm.id,
              motivo: motivo,
              dataDescarte: data,
            });
            if (!resposta.ok) {
              throw new Error(resposta.erro || "O servidor não registrou o descarte.");
            }
            alert("Descarte registrado! O estoque foi atualizado.");
            limparDescarte();
            await carregarListas();
          } catch (erro) {
            alert("Erro ao registrar o descarte: " + erro.message);
          }
        }

        // ──────────────────────────────────────────────
        // DESCARTES - HISTORICO
        // ──────────────────────────────────────────────
        var listaDescartes = document.querySelector("#listaDescartes");
        document.querySelector("#btnFiltrarDescartes").addEventListener("click", carregarDescartes);

        async function carregarDescartes() {
          var query = montarQuery({
            dataInicio: document.querySelector("#filtroDescarteInicio").value,
            dataFim: document.querySelector("#filtroDescarteFim").value,
          });
          try {
            var resposta = await requisicaoJson("/descarte/historico" + query);
            if (!resposta.ok) throw new Error(resposta.erro);
            listaDescartes.replaceChildren();
            if (resposta.descartes.length == 0) {
              linhaVazia(listaDescartes, 7, "Nenhum descarte encontrado.");
            }
            resposta.descartes.forEach(function (descarte) {
              var linha = document.createElement("tr");
              linha.append(
                criarCelula(descarte.ID_DESCARTE),
                criarCelula(formatarDataHora(descarte.DATA_DESCARTE)),
                criarCelula(descarte.NOME_PRODUTO),
                criarCelula(descarte.CODIGO_LOTE),
                criarCelula(descarte.QNT_DESCARTADA),
                criarCelula(descarte.MOTIVO_DESCARTE),
                criarCelula(descarte.NOME_ADM),
              );
              listaDescartes.appendChild(linha);
            });
          } catch (erro) {
            alert("Erro ao carregar o histórico de descartes: " + erro.message);
          }
        }

        // ──────────────────────────────────────────────
        // RELATORIOS
        // ──────────────────────────────────────────────
        // cada relatorio: filtros que aparecem, colunas, como montar a linha
        // e o resumo mostrado acima da tabela
        var relatorios = {
          "mais-vendidos": {
            filtros: ["categoria", "marca", "periodo"],
            colunas: ["#", "Produto", "Categoria", "Marca", "Qtd. vendida", "Nº de pedidos"],
            linha: function (l, i) {
              return [i + 1, l.NOME_PRODUTO, l.NOME_CATEGORIA, l.NOME_MARCA, l.QNT_VENDIDA, l.NUM_PEDIDOS];
            },
            resumo: function (linhas) {
              var total = linhas.reduce(function (s, l) { return s + Number(l.QNT_VENDIDA); }, 0);
              return linhas.length + " produto(s) · " + total + " unidade(s) vendida(s) · pedidos cancelados não contam";
            },
          },
          descartes: {
            filtros: ["periodo"],
            colunas: ["Produto", "Categoria", "Qtd. descartada", "Nº de descartes", "Valor perdido"],
            linha: function (l) {
              return [l.NOME_PRODUTO, l.NOME_CATEGORIA, l.QNT_DESCARTADA, l.NUM_DESCARTES, formatarMoeda(l.VALOR_PERDIDO)];
            },
            resumo: function (linhas) {
              var perdido = linhas.reduce(function (s, l) { return s + Number(l.VALOR_PERDIDO); }, 0);
              return linhas.length + " produto(s) · valor perdido (preço de compra): " + formatarMoeda(perdido);
            },
          },
          promocoes: {
            filtros: ["periodo"],
            colunas: ["#", "Produto", "Categoria", "Marca", "Nº de promoções", "Última promoção"],
            linha: function (l, i) {
              return [i + 1, l.NOME_PRODUTO, l.NOME_CATEGORIA, l.NOME_MARCA, l.NUM_PROMOCOES, formatarData(l.ULTIMA_PROMOCAO)];
            },
            resumo: function (linhas) {
              return linhas.length + " produto(s) já entraram em promoção";
            },
          },
          vencimento: {
            filtros: ["dias"],
            colunas: ["Produto", "Categoria", "Lote", "Validade", "Vence em", "Saldo", "Em promoção"],
            linha: function (l) {
              return [l.NOME_PRODUTO, l.NOME_CATEGORIA, l.CODIGO_LOTE, formatarData(l.DATA_VALIDADE),
                l.DIAS_RESTANTES == 0 ? "hoje" : l.DIAS_RESTANTES + " dia(s)", l.QNT_LOTE,
                l.EM_PROMOCAO == 1 ? "Sim" : "Não"];
            },
            resumo: function (linhas) {
              var total = linhas.reduce(function (s, l) { return s + Number(l.QNT_LOTE); }, 0);
              return linhas.length + " lote(s) · " + total + " unidade(s) perto do vencimento";
            },
          },
          compras: {
            filtros: ["fornecedor", "periodo"],
            colunas: ["Nº", "Data", "Fornecedor", "Itens", "Qtd. total", "Total"],
            linha: function (l) {
              return [l.ID_COMPRA, formatarDataHora(l.DATA_COMPRA), l.NOME_FANTASIA || l.NOME_FORNECEDOR,
                l.ITENS.map(textoItemCompra).join(" | "), l.QNT_TOTAL, formatarMoeda(l.VALOR_TOTAL)];
            },
            resumo: function (linhas) {
              var total = linhas.reduce(function (s, l) { return s + Number(l.VALOR_TOTAL); }, 0);
              return linhas.length + " compra(s) · total gasto: " + formatarMoeda(total);
            },
          },
        };

        var relatorioTipo = document.querySelector("#relatorioTipo");

        function mostrarFiltrosRelatorio() {
          var filtros = relatorios[relatorioTipo.value].filtros;
          document.querySelectorAll("[data-filtro]").forEach(function (campo) {
            campo.style.display = filtros.includes(campo.dataset.filtro) ? "" : "none";
          });
          document.querySelector("#relatorioCabecalho").replaceChildren();
          document.querySelector("#relatorioCorpo").replaceChildren();
          document.querySelector("#relatorioResumo").textContent =
            "Escolha os filtros e clique em Gerar.";
        }

        relatorioTipo.addEventListener("change", mostrarFiltrosRelatorio);
        document.querySelector("#btnGerarRelatorio").addEventListener("click", gerarRelatorio);
        mostrarFiltrosRelatorio();

        async function gerarRelatorio() {
          var tipo = relatorioTipo.value;
          var config = relatorios[tipo];
          var filtros = {};
          if (config.filtros.includes("categoria")) filtros.idCategoria = document.querySelector("#relatorioCategoria").value;
          if (config.filtros.includes("marca")) filtros.idMarca = document.querySelector("#relatorioMarca").value;
          if (config.filtros.includes("fornecedor")) filtros.idFornecedor = document.querySelector("#relatorioFornecedor").value;
          if (config.filtros.includes("periodo")) {
            filtros.dataInicio = document.querySelector("#relatorioInicio").value;
            filtros.dataFim = document.querySelector("#relatorioFim").value;
          }
          if (config.filtros.includes("dias")) filtros.dias = document.querySelector("#relatorioDias").value;

          try {
            var resposta = await requisicaoJson("/relatorio/" + tipo + montarQuery(filtros));
            if (!resposta.ok) throw new Error(resposta.erro);

            var cabecalho = document.createElement("tr");
            config.colunas.forEach(function (coluna) {
              var th = document.createElement("th");
              th.textContent = coluna;
              cabecalho.appendChild(th);
            });
            document.querySelector("#relatorioCabecalho").replaceChildren(cabecalho);

            var corpo = document.querySelector("#relatorioCorpo");
            corpo.replaceChildren();
            if (resposta.linhas.length == 0) {
              linhaVazia(corpo, config.colunas.length, "Nenhum dado encontrado para esses filtros.");
            }
            resposta.linhas.forEach(function (dado, indice) {
              var linha = document.createElement("tr");
              config.linha(dado, indice).forEach(function (valor) {
                linha.appendChild(criarCelula(valor));
              });
              corpo.appendChild(linha);
            });
            document.querySelector("#relatorioResumo").textContent = config.resumo(resposta.linhas);
          } catch (erro) {
            alert("Erro ao gerar o relatório: " + erro.message);
          }
        }

        // ──────────────────────────────────────────────
        // BUSCAR POR ID (produto, categoria e marca)
        // carrega o registro no formulario, pronto para editar
        // ──────────────────────────────────────────────
        async function buscarPorId(entidade, campoId) {
          var id = document.querySelector(campoId).value.trim();
          if (id == "") {
            alert("Informe o ID.");
            return null;
          }
          try {
            var resposta = await requisicaoJson(
              "/" + entidade + "/buscar/" + encodeURIComponent(id),
            );
            if (!resposta.ok) throw new Error(resposta.erro);
            return resposta[entidade];
          } catch (erro) {
            alert(erro.message);
            return null;
          }
        }

        document.querySelector("#btnBuscarIdProduto").addEventListener("click", async function () {
          var feedback = document.querySelector("#feedbackBuscaProduto");
          feedback.hidden = true;
          var produto = await buscarPorId("produto", "#buscaIdProduto");
          if (!produto) return;
          // mesmos dados que o botao de editar da tabela usa
          editarProduto.call({
            dataset: {
              id: produto.ID_PRODUTO,
              nome: produto.NOME_PRODUTO,
              categoria: produto.ID_CATEGORIA,
              marca: produto.ID_MARCA,
              preco: produto.PRECO_VENDA,
              estoque: produto.QNT_ESTOQUE,
              validade: produto.DATA_VALIDADE || "",
              descricao: produto.DESCRICAO || "",
            },
          });
          // mostra o ID encontrado (o botao Limpar esconde esta mensagem)
          feedback.textContent =
            "Produto encontrado: ID " + produto.ID_PRODUTO + " — " +
            produto.NOME_PRODUTO + " (" + produto.NOME_MARCA + "). " +
            "Os dados foram carregados no formulário para edição.";
          feedback.hidden = false;
        });

        document.querySelector("#btnBuscarIdCategoria").addEventListener("click", async function () {
          var categoria = await buscarPorId("categoria", "#buscaIdCategoria");
          if (!categoria) return;
          editarCategoria({
            dataset: {
              id: categoria.id,
              nome: categoria.nomeCategoria,
              descricao: categoria.descricao || "",
            },
          });
        });

        document.querySelector("#btnBuscarIdMarca").addEventListener("click", async function () {
          var marca = await buscarPorId("marca", "#buscaIdMarca");
          if (!marca) return;
          editarMarca({ dataset: { id: marca.id, nome: marca.nomeMarca } });
        });

        // ──────────────────────────────────────────────
        // ADMIN LOGADO: nome e botao Sair (escondidos sem login)
        // ──────────────────────────────────────────────
        var admAtual = admLogado();
        if (admAtual) {
          document.querySelector("#nomeAdm").textContent = admAtual.nome;
          document.querySelector("#menuAdm").hidden = false;
        }
        document.querySelector("#btnSairAdm").addEventListener("click", function () {
          try {
            localStorage.removeItem("adm_corte_fino");
          } catch (erro) {}
          window.location.href = "/adm";
        });

        // estado inicial dos formularios (produto em modo cadastro)
        limparFormulario();
        limparCompra();
        limparPromocao();
        limparDescarte();
      });
