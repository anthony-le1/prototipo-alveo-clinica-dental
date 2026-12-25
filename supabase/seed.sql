-- Seed de DESARROLLO con datos ficticios. Nunca cargar datos reales aquí.
-- Se ejecuta con `npx supabase db reset`. Contraseña: Demo12345!

insert into negocios (id, nombre, slug, razon_social, ruc, color_primario, direccion, whatsapp, correo)
values (
  '11111111-1111-1111-1111-111111111111', 'Alveo Demo', 'alveo-demo', 'Alveo Demo S.A. (ficticio)', '1790000000001',
  '#1E6A74',
  'Av. Ejemplo N10-20, Quito (ficticia)', '593990000000', 'contacto@alveo-demo.test'
);

insert into negocio_modulos (negocio_id, modulo_codigo)
select '11111111-1111-1111-1111-111111111111', codigo from modulos;

-- Un usuario ficticio por rol. Todos con la contraseña Demo12345!
-- gerencia y clínico deben activar el segundo factor (TOTP) en su primer ingreso.
do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  u record;
begin
  for u in
    select * from (values
      ('22222222-2222-2222-2222-222222222222'::uuid, 'gerencia@alveo-demo.test', 'Gerencia Demo', 'gerencia'),
      ('33333333-3333-3333-3333-333333333333'::uuid, 'recepcion@alveo-demo.test', 'Recepción Demo', 'recepcion'),
      ('44444444-4444-4444-4444-444444444444'::uuid, 'clinico@alveo-demo.test', 'Odontólogo Demo', 'clinico')
    ) as t(id, correo, nombre, rol)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.correo,
      crypt('Demo12345!', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
    );
    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at
    ) values (
      gen_random_uuid(), u.id, u.id,
      jsonb_build_object('sub', u.id, 'email', u.correo, 'email_verified', true),
      'email', now(), now(), now()
    );
    insert into perfiles (id, negocio_id, nombre, correo, rol) values (u.id, v_neg, u.nombre, u.correo, u.rol);
  end loop;
end;
$$;
