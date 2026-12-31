-- Funções do combate em mapa, copiadas do banco em 23/12/2026 (somente leitura).
-- É uma cópia de segurança para consulta: já está no banco, não precisa rodar.
-- Não inclui a criação das tabelas mesa_combates e combate_mapas nem as permissões.

CREATE OR REPLACE FUNCTION public.combate_acao(p_id uuid, p_actor text, p_mode text, p_updates jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.mesa_combates%rowtype; master boolean; ai int; actor jsonb; cur text; acts int; atks int;
  u jsonb; ti int; tp jsonb; patch jsonb; oa jsonb; rnd int; orig jsonb;
begin
  select * into c from public.mesa_combates where id = p_id for update;
  if not found or c.status <> 'ativo' then raise exception 'Combate não está ativo'; end if;
  orig := c.pieces;
  master := is_mesa_master(c.mesa_id);
  ai := combate_piece_index(c.pieces, p_actor);
  if ai < 0 then raise exception 'Peça não encontrada'; end if;
  actor := c.pieces->ai;
  if not (master or coalesce(actor->>'owner', '') = auth.uid()::text) then raise exception 'Esta peça não é sua'; end if;
  cur := c.turn->'order'->>coalesce((c.turn->>'index')::int, 0);
  rnd := coalesce((c.turn->>'round')::int, 1);
  acts := coalesce((c.turn->>'actions')::int, case when coalesce((c.turn->>'actionUsed')::boolean, false) then 0 else 1 end);
  atks := coalesce((c.turn->>'attacks')::int, 0);
  if p_mode = 'oportunidade' then
    oa := coalesce(c.turn->'oa', '[]'::jsonb);
    if not exists (select 1 from jsonb_array_elements(oa) e where e->>'by' = p_actor) then raise exception 'Sem ataque de oportunidade'; end if;
    c.turn := jsonb_set(c.turn, '{oa}', coalesce((select jsonb_agg(e) from jsonb_array_elements(oa) e where e->>'by' <> p_actor), '[]'::jsonb));
    c.pieces := jsonb_set(c.pieces, array[ai::text], actor || jsonb_build_object('reactedRound', rnd));
  elsif p_mode = 'recusar' then
    oa := coalesce(c.turn->'oa', '[]'::jsonb);
    c.turn := jsonb_set(c.turn, '{oa}', coalesce((select jsonb_agg(e) from jsonb_array_elements(oa) e where e->>'by' <> p_actor), '[]'::jsonb));
  else
    if cur is distinct from p_actor then raise exception 'Não é o turno desta peça'; end if;
    if p_mode = 'acao' then
      if acts <= 0 then raise exception 'A ação já foi usada'; end if;
      c.turn := c.turn || jsonb_build_object('actions', acts - 1, 'actionUsed', acts - 1 <= 0);
    elsif p_mode = 'extra' then
      if atks <= 0 then raise exception 'Sem ataque extra'; end if;
      c.turn := c.turn || jsonb_build_object('attacks', atks - 1);
    elsif p_mode <> 'livre' then
      raise exception 'Modo inválido';
    end if;
  end if;
  for u in select value from jsonb_array_elements(coalesce(p_updates, '[]'::jsonb)) loop
    ti := combate_piece_index(c.pieces, u->>'piece');
    continue when ti < 0;
    tp := c.pieces->ti;
    patch := '{}'::jsonb;
    if u ? 'hp' then patch := patch || jsonb_build_object('hp', u->'hp'); end if;
    if u ? 'mp' then patch := patch || jsonb_build_object('mp', u->'mp'); end if;
    if u ? 'mods' then patch := patch || jsonb_build_object('mods', u->'mods'); end if;
    if u ? 'effects' then patch := patch || jsonb_build_object('effects', u->'effects'); end if;
    if u ? 'down' then patch := patch || jsonb_build_object('down', u->'down'); end if;
    c.pieces := jsonb_set(c.pieces, array[ti::text], tp || patch);
  end loop;
  -- Bônus de Movimento recebido no meio do turno vale na hora.
  if cur is not null then
    ti := combate_piece_index(c.pieces, cur);
    if ti >= 0 then
      c.turn := c.turn || jsonb_build_object('moveLeft', greatest(0, coalesce((c.turn->>'moveLeft')::int, 0)
        + combate_move_of(c.pieces->ti) - combate_move_of(orig->ti)));
    end if;
  end if;
  update public.mesa_combates set pieces = c.pieces, turn = c.turn where id = p_id;
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.combate_correr(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c public.mesa_combates%rowtype; pid text; i int; pc jsonb; acts int;
begin
  select * into c from public.mesa_combates where id = p_id for update;
  if not found or c.status <> 'ativo' then raise exception 'Combate não está ativo'; end if;
  pid := c.turn->'order'->>coalesce((c.turn->>'index')::int, 0);
  i := combate_piece_index(c.pieces, pid);
  if i < 0 then raise exception 'Sem peça no turno'; end if;
  pc := c.pieces->i;
  if not (is_mesa_master(c.mesa_id) or coalesce(pc->>'owner', '') = auth.uid()::text) then raise exception 'Não é o seu turno'; end if;
  acts := coalesce((c.turn->>'actions')::int, case when coalesce((c.turn->>'actionUsed')::boolean, false) then 0 else 1 end);
  if acts <= 0 then raise exception 'A ação já foi usada'; end if;
  update public.mesa_combates set turn = turn || jsonb_build_object(
    'moveLeft', coalesce((turn->>'moveLeft')::int, 0) + greatest(1, combate_move_of(pc)),
    'actions', acts - 1, 'actionUsed', acts - 1 <= 0, 'dashed', true)
  where id = p_id;
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.combate_fim_turno(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c public.mesa_combates%rowtype; pid text; i int; pc jsonb; n int; idx int; rnd int; tries int := 0; nxt jsonb; v_pieces jsonb;
begin
  select * into c from public.mesa_combates where id = p_id for update;
  if not found or c.status <> 'ativo' then raise exception 'Combate não está ativo'; end if;
  pid := c.turn->'order'->>coalesce((c.turn->>'index')::int, 0);
  i := combate_piece_index(c.pieces, pid);
  pc := case when i >= 0 then c.pieces->i else null end;
  if not (is_mesa_master(c.mesa_id) or (pc is not null and coalesce(pc->>'owner', '') = auth.uid()::text)) then
    raise exception 'Não é o seu turno';
  end if;
  v_pieces := c.pieces;
  if pc is not null then
    pc := pc || jsonb_build_object('mods', combate_tick_list(pc->'mods'), 'effects', combate_tick_list(pc->'effects'));
    v_pieces := jsonb_set(v_pieces, array[i::text], pc);
  end if;
  n := jsonb_array_length(coalesce(c.turn->'order', '[]'::jsonb));
  if n = 0 then raise exception 'Sem ordem de turnos'; end if;
  idx := coalesce((c.turn->>'index')::int, 0);
  rnd := coalesce((c.turn->>'round')::int, 1);
  loop
    idx := idx + 1; tries := tries + 1;
    if idx >= n then idx := 0; rnd := rnd + 1; end if;
    i := combate_piece_index(v_pieces, c.turn->'order'->>idx);
    nxt := case when i >= 0 then v_pieces->i else null end;
    exit when nxt is not null and not coalesce((nxt->>'down')::boolean, false);
    exit when tries > n;
  end loop;
  update public.mesa_combates mc set pieces = v_pieces,
    turn = mc.turn || jsonb_build_object('index', idx, 'round', rnd) || combate_turn_for(coalesce(nxt, '{}'::jsonb))
  where mc.id = p_id;
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.combate_gap(ax integer, ay integer, asz integer, bx integer, by integer, bsz integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select greatest(0, bx - (ax + asz), ax - (bx + bsz), by - (ay + asz), ay - (by + bsz))
$function$;

CREATE OR REPLACE FUNCTION public.combate_iniciativa(p_id uuid, p_piece text, p_roll integer, p_da integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c public.mesa_combates%rowtype; i int; pc jsonb; master boolean;
begin
  select * into c from public.mesa_combates where id = p_id for update;
  if not found or c.status = 'encerrado' then raise exception 'Combate encerrado'; end if;
  master := is_mesa_master(c.mesa_id);
  i := combate_piece_index(c.pieces, p_piece);
  if i < 0 then raise exception 'Peça não encontrada'; end if;
  pc := c.pieces->i;
  if not (master or coalesce(pc->>'owner', '') = auth.uid()::text) then raise exception 'Esta peça não é sua'; end if;
  if p_roll < 1 or p_roll > 100 then raise exception 'Rolagem inválida'; end if;
  if not master and (pc ? 'initRoll') then raise exception 'Iniciativa já rolada'; end if;
  pc := pc || jsonb_build_object('initRoll', p_roll);
  if p_da is not null then pc := pc || jsonb_build_object('da', greatest(0, least(200, p_da))); end if;
  update public.mesa_combates set pieces = jsonb_set(pieces, array[i::text], pc) where id = p_id;
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.combate_move_of(pc jsonb)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select greatest(0, coalesce((pc->>'move')::int, 1) + coalesce((
    select sum(coalesce((m->>'valor')::int, 0)) from jsonb_array_elements(coalesce(pc->'mods', '[]'::jsonb)) m
    where m->>'stat' in ('Movimento', 'Destreza')), 0))::int
$function$;

CREATE OR REPLACE FUNCTION public.combate_mover(p_id uuid, p_piece text, p_x integer, p_y integer, p_cost integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.mesa_combates%rowtype;
  i int; pc jsonb; q jsonb; master boolean; is_current boolean; w int; h int; cell text; left_ int;
  ox int; oy int; sz int; qs int; rnd int; oa jsonb;
begin
  select * into c from public.mesa_combates where id = p_id for update;
  if not found then raise exception 'Combate não encontrado'; end if;
  master := is_mesa_master(c.mesa_id);
  i := combate_piece_index(c.pieces, p_piece);
  if i < 0 then raise exception 'Peça não encontrada'; end if;
  pc := c.pieces->i;
  is_current := c.status = 'ativo' and (c.turn->'order'->>coalesce((c.turn->>'index')::int, 0)) = p_piece;
  w := coalesce((c.map->>'w')::int, 0); h := coalesce((c.map->>'h')::int, 0);
  if p_x < 0 or p_y < 0 or p_x >= w or p_y >= h then raise exception 'Fora do mapa'; end if;
  if not master then
    if c.status <> 'ativo' then raise exception 'O combate não começou'; end if;
    if coalesce(pc->>'owner', '') <> auth.uid()::text then raise exception 'Esta peça não é sua'; end if;
    if not is_current then raise exception 'Não é o seu turno'; end if;
    cell := substr(coalesce(c.map->>'cells', ''), p_y * w + p_x + 1, 1);
    if cell is null or cell in ('', ' ', '1') then raise exception 'Quadrado bloqueado'; end if;
    if p_cost < 1 then raise exception 'Movimento inválido'; end if;
  end if;
  oa := coalesce(c.turn->'oa', '[]'::jsonb);
  if is_current then
    left_ := coalesce((c.turn->>'moveLeft')::int, 0);
    if not master and p_cost > left_ then raise exception 'Movimento insuficiente'; end if;
    c.turn := jsonb_set(c.turn, '{moveLeft}', to_jsonb(greatest(0, left_ - greatest(p_cost, 0))));
    -- Ataque de oportunidade: inimigos que estavam encostados e deixam de estar.
    ox := (pc->>'x')::int; oy := (pc->>'y')::int; sz := greatest(1, coalesce((pc->>'size')::int, 1));
    rnd := coalesce((c.turn->>'round')::int, 1);
    if ox is not null and oy is not null then
      for q in select value from jsonb_array_elements(c.pieces) loop
        continue when q->>'id' = p_piece or coalesce((q->>'down')::boolean, false) or q->>'x' is null;
        continue when combate_side(q) = combate_side(pc);
        continue when coalesce((q->>'reactedRound')::int, 0) = rnd;
        qs := greatest(1, coalesce((q->>'size')::int, 1));
        if combate_gap(ox, oy, sz, (q->>'x')::int, (q->>'y')::int, qs) = 0
           and combate_gap(p_x, p_y, sz, (q->>'x')::int, (q->>'y')::int, qs) > 0
           and not exists (select 1 from jsonb_array_elements(oa) e where e->>'by' = q->>'id' and e->>'target' = p_piece) then
          oa := oa || jsonb_build_array(jsonb_build_object('by', q->>'id', 'target', p_piece));
        end if;
      end loop;
    end if;
    c.turn := jsonb_set(c.turn, '{oa}', oa);
  end if;
  pc := jsonb_set(jsonb_set(pc, '{x}', to_jsonb(p_x)), '{y}', to_jsonb(p_y));
  update public.mesa_combates set pieces = jsonb_set(pieces, array[i::text], pc), turn = c.turn where id = p_id;
  return jsonb_build_object('ok', true, 'oa', oa);
end $function$;

CREATE OR REPLACE FUNCTION public.combate_piece_index(p_pieces jsonb, p_piece text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce((select (ord - 1)::int from jsonb_array_elements(p_pieces) with ordinality e(v, ord) where v->>'id' = p_piece limit 1), -1)
$function$;

CREATE OR REPLACE FUNCTION public.combate_side(pc jsonb)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case when pc->>'lado' in ('j', 'm') then pc->>'lado'
              when coalesce(pc->>'owner', '') <> '' or pc->>'kind' = 'char' then 'j' else 'm' end
$function$;

CREATE OR REPLACE FUNCTION public.combate_tick_list(l jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(case when coalesce((e->>'turnos')::int, 0) > 1 then jsonb_set(e, '{turnos}', to_jsonb((e->>'turnos')::int - 1)) else e end), '[]'::jsonb)
  from jsonb_array_elements(coalesce(l, '[]'::jsonb)) e
  where coalesce((e->>'turnos')::int, 0) <> 1
$function$;

CREATE OR REPLACE FUNCTION public.combate_turn_for(pc jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'moveLeft', combate_move_of(pc),
    'actions', greatest(0, 1 + coalesce((select sum(coalesce((m->>'valor')::int, 0)) from jsonb_array_elements(coalesce(pc->'mods', '[]'::jsonb)) m where m->>'stat' = 'Ações extras'), 0))::int,
    'attacks', greatest(0, coalesce((select sum(coalesce((m->>'valor')::int, 0)) from jsonb_array_elements(coalesce(pc->'mods', '[]'::jsonb)) m where m->>'stat' = 'Ataques extras'), 0))::int,
    'actionUsed', false, 'dashed', false, 'oa', '[]'::jsonb)
$function$;

CREATE OR REPLACE FUNCTION public.mesa_combates_touch()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin new.updated_at := now(); return new; end $function$;
