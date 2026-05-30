CREATE DATABASE _supabase OWNER supabase_admin;

\connect _supabase

CREATE SCHEMA IF NOT EXISTS _analytics AUTHORIZATION supabase_admin;
ALTER ROLE supabase_admin SET search_path TO _analytics, public;
