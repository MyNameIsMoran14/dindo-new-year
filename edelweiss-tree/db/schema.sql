CREATE TABLE IF NOT EXISTS ornaments (
  id uuid PRIMARY KEY,
  nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 28),
  wish text NOT NULL CHECK (char_length(wish) <= 160),
  color text NOT NULL CHECK (color IN ('chrome', 'white', 'green')),
  shape text NOT NULL DEFAULT 'ball' CHECK (shape IN ('ball', 'clover')),
  x double precision NOT NULL,
  y double precision NOT NULL,
  z double precision NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ornaments_created_at ON ornaments (created_at DESC, id DESC);
