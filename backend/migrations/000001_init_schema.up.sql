-- KcalLift 3NF PostgreSQL Schema (11 normalized tables)

CREATE TABLE users (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email         text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    role          text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    scopes        text[] NOT NULL DEFAULT '{}',
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE refresh_tokens (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens (user_id);

CREATE TABLE profiles (
    user_id               uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    display_name          text NOT NULL,
    sex                   text NOT NULL CHECK (sex IN ('male', 'female')),
    age                   integer NOT NULL CHECK (age BETWEEN 13 AND 100),
    height_cm             numeric(5,2) NOT NULL CHECK (height_cm BETWEEN 100 AND 250),
    current_weight_kg     numeric(5,2) NOT NULL CHECK (current_weight_kg BETWEEN 30 AND 300),
    activity_level        text NOT NULL CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
    goal                  text NOT NULL CHECK (goal IN ('cut', 'maintain', 'bulk')),
    experience_level      text NOT NULL CHECK (experience_level IN ('beginner', 'intermediate', 'advanced')),
    equipment             text NOT NULL CHECK (equipment IN ('full_gym', 'home_dumbbell', 'bodyweight')),
    workout_days_per_week integer NOT NULL CHECK (workout_days_per_week BETWEEN 2 AND 6),
    bmr                   integer NOT NULL CHECK (bmr >= 0),
    tdee                  integer NOT NULL CHECK (tdee >= 0),
    target_calories       integer NOT NULL CHECK (target_calories >= 0),
    target_protein_g      integer NOT NULL CHECK (target_protein_g >= 0),
    target_carbs_g        integer NOT NULL CHECK (target_carbs_g >= 0),
    target_fat_g          integer NOT NULL CHECK (target_fat_g >= 0),
    timezone              text NOT NULL DEFAULT 'UTC',
    onboarding_completed  boolean NOT NULL DEFAULT false,
    updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE weight_logs (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    weight_kg   numeric(5,2) NOT NULL CHECK (weight_kg BETWEEN 30 AND 300),
    logged_date date NOT NULL,
    note        text NOT NULL DEFAULT '',
    created_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, logged_date)
);
CREATE INDEX idx_weight_logs_user_date ON weight_logs (user_id, logged_date DESC);

CREATE TABLE food_references (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name                 text NOT NULL,
    normalized_name      text NOT NULL UNIQUE,
    serving_unit         text NOT NULL,
    calories_per_serving integer NOT NULL CHECK (calories_per_serving >= 0),
    protein_g            numeric(6,1) NOT NULL CHECK (protein_g >= 0),
    carbs_g              numeric(6,1) NOT NULL CHECK (carbs_g >= 0),
    fat_g                numeric(6,1) NOT NULL CHECK (fat_g >= 0),
    category             text NOT NULL
);
CREATE INDEX idx_food_references_normalized_name ON food_references (normalized_name);
CREATE INDEX idx_food_references_category ON food_references (category);

CREATE TABLE meal_logs (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    logged_date       date NOT NULL,
    meal_type         text NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
    title             text NOT NULL,
    source            text NOT NULL CHECK (source IN ('photo', 'note', 'hybrid', 'manual')),
    raw_note          text NOT NULL DEFAULT '',
    image_key         text,
    ai_confidence     text NOT NULL DEFAULT 'high' CHECK (ai_confidence IN ('high', 'medium', 'low')),
    portion_multiplier numeric(4,2) NOT NULL DEFAULT 1.00 CHECK (portion_multiplier BETWEEN 0.25 AND 2.50),
    total_calories    integer NOT NULL CHECK (total_calories >= 0),
    total_protein_g   numeric(6,1) NOT NULL CHECK (total_protein_g >= 0),
    total_carbs_g     numeric(6,1) NOT NULL CHECK (total_carbs_g >= 0),
    total_fat_g       numeric(6,1) NOT NULL CHECK (total_fat_g >= 0),
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_meal_logs_user_date ON meal_logs (user_id, logged_date DESC);
CREATE INDEX idx_meal_logs_user_meal_type ON meal_logs (user_id, meal_type);
CREATE INDEX idx_meal_logs_total_calories ON meal_logs (total_calories);

CREATE TABLE meal_items (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    meal_log_id  uuid NOT NULL REFERENCES meal_logs(id) ON DELETE CASCADE,
    food_ref_id  uuid REFERENCES food_references(id) ON DELETE SET NULL,
    name         text NOT NULL,
    portion_text text NOT NULL,
    calories     integer NOT NULL CHECK (calories >= 0),
    protein_g    numeric(6,1) NOT NULL CHECK (protein_g >= 0),
    carbs_g      numeric(6,1) NOT NULL CHECK (carbs_g >= 0),
    fat_g        numeric(6,1) NOT NULL CHECK (fat_g >= 0),
    sort_order   integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0)
);
CREATE INDEX idx_meal_items_meal_log_id ON meal_items (meal_log_id);
CREATE INDEX idx_meal_items_food_ref_id ON meal_items (food_ref_id) WHERE food_ref_id IS NOT NULL;

CREATE TABLE workout_programs (
    id               text PRIMARY KEY,
    name             text NOT NULL,
    goal             text NOT NULL CHECK (goal IN ('cut', 'maintain', 'bulk')),
    experience_level text NOT NULL CHECK (experience_level IN ('beginner', 'intermediate', 'advanced')),
    equipment        text NOT NULL CHECK (equipment IN ('full_gym', 'home_dumbbell', 'bodyweight')),
    days_per_week    integer NOT NULL CHECK (days_per_week BETWEEN 2 AND 6),
    summary          text NOT NULL,
    is_active        boolean NOT NULL DEFAULT true,
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_workout_programs_match ON workout_programs (goal, equipment, experience_level);

CREATE TABLE exercises (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name         text NOT NULL UNIQUE,
    muscle_group text NOT NULL CHECK (muscle_group IN ('chest', 'back', 'legs', 'shoulders', 'arms', 'core')),
    equipment    text NOT NULL CHECK (equipment IN ('full_gym', 'home_dumbbell', 'bodyweight')),
    difficulty   text NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    default_sets integer NOT NULL CHECK (default_sets BETWEEN 1 AND 10),
    default_reps text NOT NULL,
    rest_sec     integer NOT NULL CHECK (rest_sec BETWEEN 15 AND 600),
    cue          text NOT NULL
);
CREATE INDEX idx_exercises_filters ON exercises (muscle_group, equipment, difficulty);

CREATE TABLE workout_program_exercises (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id    text NOT NULL REFERENCES workout_programs(id) ON DELETE CASCADE,
    exercise_id   uuid NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
    day_index     integer NOT NULL CHECK (day_index BETWEEN 1 AND 7),
    session_title text NOT NULL,
    session_focus text NOT NULL,
    sets          integer NOT NULL CHECK (sets BETWEEN 1 AND 10),
    reps          text NOT NULL,
    rest_sec      integer NOT NULL CHECK (rest_sec BETWEEN 15 AND 600),
    sort_order    integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    UNIQUE (program_id, day_index, exercise_id)
);
CREATE INDEX idx_workout_program_exercises_program_day ON workout_program_exercises (program_id, day_index);
CREATE INDEX idx_workout_program_exercises_exercise_id ON workout_program_exercises (exercise_id);

CREATE TABLE workout_completions (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    program_id        text NOT NULL REFERENCES workout_programs(id) ON DELETE CASCADE,
    session_day_index integer NOT NULL CHECK (session_day_index BETWEEN 1 AND 7),
    week_start_date   date NOT NULL,
    completed_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, program_id, session_day_index, week_start_date)
);
CREATE INDEX idx_workout_completions_user_week ON workout_completions (user_id, week_start_date DESC);
CREATE INDEX idx_workout_completions_program_id ON workout_completions (program_id);
