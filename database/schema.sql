CREATE DATABASE IF NOT EXISTS habitflow_db;

USE habitflow_db;

CREATE TABLE IF NOT EXISTS habits (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'Personal',
  color VARCHAR(20) NOT NULL DEFAULT '#1a73e8',
  target VARCHAR(120) DEFAULT '',
  created_at DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS habit_completions (
  habit_id VARCHAR(40) NOT NULL,
  completion_date DATE NOT NULL,
  PRIMARY KEY (habit_id, completion_date),
  CONSTRAINT fk_habit_completions_habit
    FOREIGN KEY (habit_id)
    REFERENCES habits(id)
    ON DELETE CASCADE
);

