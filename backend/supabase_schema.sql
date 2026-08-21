-- ============================================================
-- TABELA: usuarios
-- Perfil público do usuário, vinculado ao auth.users do Supabase
-- ============================================================
CREATE TABLE IF NOT EXISTS public.usuarios (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    TEXT UNIQUE NOT NULL,
  email       TEXT UNIQUE NOT NULL,
  foto_perfil TEXT DEFAULT NULL,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Trigger para criar perfil automaticamente ao registrar
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.usuarios (id, username, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || LEFT(NEW.id::TEXT, 8)),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- TABELA: characters
-- Ficha completa de personagem D&D 5e (2024)
-- Substitui a antiga tabela "fichas" de Tormenta 20
-- ============================================================
CREATE TABLE IF NOT EXISTS public.characters (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,

  -- === IDENTIDADE ===
  name                TEXT NOT NULL,
  species             TEXT NOT NULL DEFAULT '',
  background          TEXT NOT NULL DEFAULT '',
  alignment           TEXT DEFAULT '',
  backstory           TEXT DEFAULT '',
  foto_personagem     TEXT DEFAULT NULL,

  -- === CLASSE ===
  classes             JSONB NOT NULL DEFAULT '[{"name":"","subclass":"","level":1}]',
  -- Formato: [{ "name": "Fighter", "subclass": "Champion", "level": 5 }]
  level               INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1 AND level <= 20),
  experience_points   INTEGER DEFAULT 0,
  is_multiclass       BOOLEAN DEFAULT FALSE,

  -- === ABILITY SCORES ===
  abilities           JSONB NOT NULL DEFAULT '{"FOR":10, "DES":10, "CON":10, "INT":10, "SAB":10, "CAR":10}',

  -- === COMBAT STATS ===
  hp_max              INTEGER NOT NULL DEFAULT 10,
  hp_current          INTEGER NOT NULL DEFAULT 10,
  hp_temp             INTEGER DEFAULT 0,
  armor_class         INTEGER NOT NULL DEFAULT 10,
  speed               INTEGER NOT NULL DEFAULT 30,
  initiative_bonus    INTEGER DEFAULT 0,
  hit_dice            JSONB DEFAULT '{"total": "1d10", "available": 1}',
  death_saves         JSONB DEFAULT '{"successes": 0, "failures": 0}',

  -- === PROFICIENCIES & SKILLS ===
  proficiency_bonus   INTEGER NOT NULL DEFAULT 2,
  saving_throws       JSONB DEFAULT '[]', -- Array de habilidades proficientes ex: ["FOR", "CON"]
  skills              JSONB DEFAULT '[]', -- Array de proficiências ex: [{"name":"Acrobacia","type":"proficient"}]
  languages           JSONB DEFAULT '["Comum"]',
  tool_proficiencies  JSONB DEFAULT '[]',

  -- === EQUIPMENT & WEALTH ===
  equipment           JSONB DEFAULT '[]',
  wealth              JSONB DEFAULT '{"cp":0, "sp":0, "ep":0, "gp":0, "pp":0}',
  carrying_capacity   INTEGER DEFAULT 150,

  -- === MAGIC & SPELLS ===
  spellcasting_ability TEXT DEFAULT NULL,
  spell_save_dc       INTEGER DEFAULT 10,
  spell_attack_bonus  INTEGER DEFAULT 2,
  spell_slots         JSONB DEFAULT '{}', -- Estado atual dos slots
  spells_known        JSONB DEFAULT '[]',

  -- === FEATURES & TRAITS ===
  features            JSONB DEFAULT '[]',

  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- TABELA: campanhas
-- Campanhas (mesmo conceito antigo, mas linkando characters)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.campanhas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mestre_id   UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  nome        TEXT NOT NULL,
  sistema     TEXT NOT NULL DEFAULT 'D&D 5e (2024)',
  descricao   TEXT DEFAULT '',
  imagem      TEXT DEFAULT NULL,
  jogadores   JSONB DEFAULT '[]', -- Array de user_ids ou IDs de characters
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- CONFIGURAÇÃO STORAGE
-- ============================================================
-- Para executar via painel Supabase -> Storage -> New Bucket
-- Criar os seguintes buckets como Public:
-- 1. fotos_perfil
-- 2. fotos_personagens
-- 3. imagens_campanhas
