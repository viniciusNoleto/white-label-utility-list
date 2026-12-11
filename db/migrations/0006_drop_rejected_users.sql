-- Não existe mais conta "rejeitada": rejeitar uma solicitação de acesso apaga a solicitação
-- (a pessoa pode se cadastrar de novo). Solicitações rejeitadas antes desta mudança saem aqui;
-- tokens vão junto por ON DELETE CASCADE e registros criados por elas ficam sem autor (SET NULL).
DELETE FROM "users" WHERE "status" = 'rejected';
