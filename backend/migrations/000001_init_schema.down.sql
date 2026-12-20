-- Rollback KcalLift 3NF PostgreSQL Schema in reverse dependency order

DROP TABLE IF EXISTS workout_completions;
DROP TABLE IF EXISTS workout_program_exercises;
DROP TABLE IF EXISTS exercises;
DROP TABLE IF EXISTS workout_programs;
DROP TABLE IF EXISTS meal_items;
DROP TABLE IF EXISTS meal_logs;
DROP TABLE IF EXISTS food_references;
DROP TABLE IF EXISTS weight_logs;
DROP TABLE IF EXISTS profiles;
DROP TABLE IF EXISTS refresh_tokens;
DROP TABLE IF EXISTS users;
