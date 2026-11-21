-- Alteracoes de estrutura do banco, em ordem. Rode as que ainda nao
-- foram aplicadas no seu banco.

-- 2026-11-19: data de validade do produto (opcional).
-- Produtos que tem lotes tambem mostram a validade do lote mais proximo
-- de vencer (LOTE.ID_PRODUTO ja liga o lote ao produto).
alter table PRODUTOS add column DATA_VALIDADE date null after QNT_ESTOQUE;

-- 2026-11-21: remove FK duplicada em SOCIO (FK_SOCIO_CLIENTE ja faz a mesma ligacao).
alter table SOCIO drop foreign key SOCIO_ibfk_1;
