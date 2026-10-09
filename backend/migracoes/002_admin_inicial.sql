-- Primeiro administrador. Só age enquanto NÃO existir nenhum admin: assim não
-- recria o admin depois que alguém o remover de propósito, e não abre brecha
-- para outras contas. Para promover/remover outros, use scripts/promover-admin.js.
UPDATE usuarios
   SET papel = 'admin'
 WHERE email = 'goecooficial@gmail.com'
   AND NOT EXISTS (SELECT 1 FROM usuarios WHERE papel = 'admin');
