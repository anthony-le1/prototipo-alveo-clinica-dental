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

-- Usuario de gerencia: gerencia@alveo-demo.test
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222',
  'authenticated', 'authenticated', 'gerencia@alveo-demo.test',
  crypt('Demo12345!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
);
insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at
) values (
  gen_random_uuid(), '22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222',
  '{"sub":"22222222-2222-2222-2222-222222222222","email":"gerencia@alveo-demo.test","email_verified":true}',
  'email', now(), now(), now()
);
insert into perfiles (id, negocio_id, nombre, rol) values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Gerencia Demo', 'gerencia');
