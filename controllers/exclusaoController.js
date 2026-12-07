const Fisica = require("../models/clientesModel");
const Administrador = require("../models/administradorModel");
const Juridica = require("../models/fornecedorModel");
const Assinatura = require("../models/socioModel");

//o controller so le o id da URL e devolve a resposta:
//as regras de exclusao (pedidos em aberto, compras...) ficam nos models
class ExclusaoController {
  async excluirUsuario(req, res) {
    res.send(await new Fisica().excluir(req.params.id));
  }

  async excluirAdministrador(req, res) {
    res.send(await new Administrador().excluir(req.params.id));
  }

  async excluirFornecedor(req, res) {
    res.send(await new Juridica().excluir(req.params.id));
  }

  async excluirSocio(req, res) {
    res.send(await new Assinatura().excluir(req.params.id));
  }
}

module.exports = ExclusaoController;
