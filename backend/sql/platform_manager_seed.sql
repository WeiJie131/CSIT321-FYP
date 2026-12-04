-- GardenLens: Platform Manager account data for Supabase
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
--
-- Creates a Platform Manager authentication account (pm@gardenlens.sg / Password123!)
-- and ensures the corresponding public.profiles row has role = 'platform_manager'
-- and account_status = 'active'.
-- Change the email/password immediately after first login in production.

create extension if not exists pgcrypto;

do $$
declare
    v_user_id uuid;
    v_email text := 'pm@gardenlens.sg';
    v_password text := 'Password123!';
    v_full_name text := 'Daniel Wong';
begin
    select id into v_user_id
    from auth.users
    where lower(email) = lower(v_email)
    limit 1;

    if v_user_id is null then
        v_user_id := gen_random_uuid();

        insert into auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            raw_app_meta_data,
            raw_user_meta_data,
            created_at,
            updated_at,
            confirmation_token,
            email_change,
            email_change_token_new,
            recovery_token
        ) values (
            '00000000-0000-0000-0000-000000000000',
            v_user_id,
            'authenticated',
            'authenticated',
            v_email,
            crypt(v_password, gen_salt('bf')),
            now(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            jsonb_build_object(
                'full_name', v_full_name,
                'country', 'Singapore',
                'resident_status', 'local',
                'plant_enthusiast', false
            ),
            now(),
            now(),
            '',
            '',
            '',
            ''
        );

        insert into auth.identities (
            id,
            user_id,
            identity_data,
            provider,
            provider_id,
            last_sign_in_at,
            created_at,
            updated_at
        ) values (
            gen_random_uuid(),
            v_user_id,
            jsonb_build_object(
                'sub', v_user_id::text,
                'email', v_email
            ),
            'email',
            v_user_id::text,
            now(),
            now(),
            now()
        );
    end if;

    insert into public.profiles (
        id,
        full_name,
        country,
        resident_status,
        role,
        account_status
    ) values (
        v_user_id,
        v_full_name,
        'Singapore',
        'local',
        'platform_manager',
        'active'
    )
    on conflict (id) do update
    set
        full_name = excluded.full_name,
        role = 'platform_manager',
        account_status = 'active';
end $$;

-- Ensure contributions supports both storycard additions and section edits
alter table if exists public.contributions
    add column if not exists action_type text default 'edit';

alter table if exists public.contributions
    add column if not exists proposed_storycard jsonb;

alter table if exists public.contributions
    alter column storycard_id drop not null;

alter table if exists public.contributions
    alter column section_name drop not null;
