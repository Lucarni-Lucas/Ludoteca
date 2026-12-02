-- La cuenta de Steam que ya se importó en 04 cuenta como carga inicial hecha (05-tiendas-y-steam, design.md §4).
-- SQL a mano aprobado. Sin esto, la sincronización no sumaría juegos nuevos hasta volver a confirmar una importación.
update "store_connection" as "sc" set "initial_load_at" = "sc"."updated_at"
from "store" as "st"
where "st"."id" = "sc"."store_id"
  and "st"."slug" = 'steam'
  and "st"."user_id" is null
  and exists (
    select 1 from "import_item" as "ii"
    where "ii"."user_id" = "sc"."user_id" and "ii"."source" = 'steam' and "ii"."confirmed_at" is not null
  );
