-- Alteracoes de estrutura do banco, em ordem. Rode as que ainda nao
-- foram aplicadas no seu banco.

-- 2026-11-19: data de validade do produto (opcional).
-- Produtos que tem lotes tambem mostram a validade do lote mais proximo
-- de vencer (LOTE.ID_PRODUTO ja liga o lote ao produto).
alter table PRODUTOS add column DATA_VALIDADE date null after QNT_ESTOQUE;

-- 2026-11-21: remove FK duplicada em SOCIO (FK_SOCIO_CLIENTE ja faz a mesma ligacao).
alter table SOCIO drop foreign key SOCIO_ibfk_1;

-- 2026-12-06: tudo pelo lote (correcoes do professor no modelo conceitual).
-- ItemPedido, It_Descarte e It_Promo sao classes associativas com LOTE:
--   * ITENS_PEDIDOS e ITENS_PEDIDO_LOTE viram uma tabela so: ITENS_PEDIDOS
--     (ID_PEDIDO, ID_LOTE, QNT_PEDIDO, OBSERVACAO_PEDIDO). O produto vem do lote.
--   * DESCARTE vira o cabecalho (adm, data, motivo) e os lotes descartados
--     ficam em ITENS_DESCARTE (um descarte pode ter varios lotes).
--   * PROMOCAO_PRODUTO vira PROMOCAO_LOTE (a promocao vale para o lote).
-- Itens de pedidos antigos sem lote ficam ligados a um lote LEGADO
-- (quantidade 0) do produto. Nada do historico e apagado.

-- 1) lote LEGADO (quantidade 0) para os produtos com item de pedido sem lote
--    ou com promocao antiga
insert into LOTE (ID_PRODUTO, DATA_VALIDADE, QNT_LOTE, CODIGO_LOTE, DATA_FABRICACAO)
select x.ID_PRODUTO, curdate(), 0, 'LEGADO', curdate() from (
  select i.ID_PRODUTO from ITENS_PEDIDOS i
  where not exists (select 1 from ITENS_PEDIDO_LOTE il
                    where il.ID_PEDIDO = i.ID_PEDIDO and il.ID_PRODUTO = i.ID_PRODUTO)
  union
  select pp.ID_PRODUTO from PROMOCAO_PRODUTO pp
) x;

-- 2) itens do pedido por lote (tabela nova, preenchida com os dados atuais)
create table ITENS_PEDIDOS_NOVA (
  ID_PEDIDO int not null,
  ID_LOTE int not null,
  QNT_PEDIDO int not null,
  OBSERVACAO_PEDIDO varchar(255) default null,
  primary key (ID_PEDIDO, ID_LOTE),
  key ID_LOTE (ID_LOTE),
  foreign key (ID_PEDIDO) references PEDIDOS (ID_PEDIDO),
  foreign key (ID_LOTE) references LOTE (ID_LOTE),
  check (QNT_PEDIDO > 0)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_0900_ai_ci;

insert into ITENS_PEDIDOS_NOVA (ID_PEDIDO, ID_LOTE, QNT_PEDIDO, OBSERVACAO_PEDIDO)
select il.ID_PEDIDO, il.ID_LOTE, il.QNT, i.OBSERVACAO_PEDIDO
from ITENS_PEDIDO_LOTE il
inner join ITENS_PEDIDOS i on i.ID_PEDIDO = il.ID_PEDIDO and i.ID_PRODUTO = il.ID_PRODUTO;

insert into ITENS_PEDIDOS_NOVA (ID_PEDIDO, ID_LOTE, QNT_PEDIDO, OBSERVACAO_PEDIDO)
select i.ID_PEDIDO, l.ID_LOTE, i.QNT_PEDIDO, i.OBSERVACAO_PEDIDO
from ITENS_PEDIDOS i
inner join LOTE l on l.ID_PRODUTO = i.ID_PRODUTO and l.CODIGO_LOTE = 'LEGADO'
where not exists (select 1 from ITENS_PEDIDO_LOTE il
                  where il.ID_PEDIDO = i.ID_PEDIDO and il.ID_PRODUTO = i.ID_PRODUTO);

-- 3) lotes de cada descarte (o descarte antigo tinha um lote so)
create table ITENS_DESCARTE (
  ID_DESCARTE int not null,
  ID_LOTE int not null,
  QNT_DESCARTADA int not null,
  primary key (ID_DESCARTE, ID_LOTE),
  key ID_LOTE (ID_LOTE),
  foreign key (ID_DESCARTE) references DESCARTE (ID_DESCARTE) on delete cascade,
  foreign key (ID_LOTE) references LOTE (ID_LOTE),
  check (QNT_DESCARTADA > 0)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_0900_ai_ci;

insert into ITENS_DESCARTE (ID_DESCARTE, ID_LOTE, QNT_DESCARTADA)
select ID_DESCARTE, ID_LOTE, QNT_DESCARTADA from DESCARTE;

-- 4) promocao por lote. Promocoes antigas (que eram por produto) ficam com os
--    lotes do produto que estavam na validade durante a promocao; se nenhum
--    estava, com o lote LEGADO do produto
create table PROMOCAO_LOTE (
  ID_PROMOCAO int not null,
  ID_LOTE int not null,
  primary key (ID_PROMOCAO, ID_LOTE),
  key ID_LOTE (ID_LOTE),
  foreign key (ID_PROMOCAO) references PROMOCAO (ID_PROMOCAO),
  foreign key (ID_LOTE) references LOTE (ID_LOTE)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_0900_ai_ci;

insert into PROMOCAO_LOTE (ID_PROMOCAO, ID_LOTE)
select pp.ID_PROMOCAO, l.ID_LOTE
from PROMOCAO_PRODUTO pp
inner join PROMOCAO pr on pr.ID_PROMOCAO = pp.ID_PROMOCAO
inner join LOTE l on l.ID_PRODUTO = pp.ID_PRODUTO
where l.CODIGO_LOTE <> 'LEGADO'
  and l.DATA_FABRICACAO <= pr.DATA_FIM and l.DATA_VALIDADE >= pr.DATA_INICIO;

insert into PROMOCAO_LOTE (ID_PROMOCAO, ID_LOTE)
select pp.ID_PROMOCAO, l.ID_LOTE
from PROMOCAO_PRODUTO pp
inner join LOTE l on l.ID_PRODUTO = pp.ID_PRODUTO and l.CODIGO_LOTE = 'LEGADO'
where not exists (select 1 from PROMOCAO_LOTE pl
                  inner join LOTE l2 on l2.ID_LOTE = pl.ID_LOTE
                  where pl.ID_PROMOCAO = pp.ID_PROMOCAO and l2.ID_PRODUTO = pp.ID_PRODUTO);

-- 5) tira as tabelas e colunas antigas (os dados ja estao nas novas)
alter table DESCARTE drop foreign key DESCARTE_ibfk_1, drop check DESCARTE_chk_1;
alter table DESCARTE drop column ID_LOTE, drop column QNT_DESCARTADA;
drop table ITENS_PEDIDO_LOTE;
drop table ITENS_PEDIDOS;
rename table ITENS_PEDIDOS_NOVA to ITENS_PEDIDOS;
drop table PROMOCAO_PRODUTO;
