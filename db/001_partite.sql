BEGIN;
CREATE TABLE IF NOT EXISTS atc_players (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (trim(name) <> '')
);
CREATE TABLE IF NOT EXISTS atc_matches (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  played_on date NOT NULL,
  opponent text NOT NULL CHECK (trim(opponent) <> ''),
  scored integer NOT NULL CHECK (scored >= 0),
  conceded integer NOT NULL CHECK (conceded >= 0),
  ratings_closed boolean NOT NULL DEFAULT false
);
ALTER TABLE atc_matches ADD COLUMN IF NOT EXISTS goal_assists jsonb NOT NULL DEFAULT '[]';
ALTER TABLE atc_matches ADD COLUMN IF NOT EXISTS goal_events jsonb;
ALTER TABLE atc_matches ADD COLUMN IF NOT EXISTS ratings_reopenable boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS atc_matches_date ON atc_matches (played_on DESC, id DESC);
CREATE TABLE IF NOT EXISTS atc_appearances (
  match_id integer REFERENCES atc_matches NOT NULL,
  player_id integer REFERENCES atc_players NOT NULL,
  slot smallint NOT NULL CHECK (slot BETWEEN 1 AND 8),
  goals smallint NOT NULL DEFAULT 0 CHECK (goals >= 0),
  assists smallint NOT NULL DEFAULT 0 CHECK (assists >= 0),
  rating_average numeric,
  PRIMARY KEY (match_id, player_id),
  UNIQUE (match_id, slot)
);
ALTER TABLE atc_appearances ADD COLUMN IF NOT EXISTS is_mvp boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS atc_match_one_mvp ON atc_appearances(match_id) WHERE is_mvp;
CREATE TABLE IF NOT EXISTS atc_votes (
  match_id integer NOT NULL,
  voter integer NOT NULL,
  recipient integer NOT NULL,
  score numeric NOT NULL CHECK (score::text NOT IN ('NaN','Infinity','-Infinity')),
  PRIMARY KEY (match_id, voter, recipient),
  FOREIGN KEY (match_id, voter) REFERENCES atc_appearances(match_id, player_id),
  FOREIGN KEY (match_id, recipient) REFERENCES atc_appearances(match_id, player_id),
  CHECK (voter <> recipient)
);

-- Le votazioni e la chiusura acquisiscono lo stesso lock sulla partita.
CREATE OR REPLACE FUNCTION atc_check_vote() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.match_id, NEW.voter, NEW.recipient) IS DISTINCT FROM
       (OLD.match_id, OLD.voter, OLD.recipient) THEN
      RAISE EXCEPTION 'Cannot reassign vote';
    END IF;
  END IF;
  IF (SELECT ratings_closed FROM atc_matches WHERE id = NEW.match_id FOR UPDATE) THEN
    RAISE EXCEPTION 'Ratings already closed';
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER atc_check_vote BEFORE INSERT OR UPDATE ON atc_votes
FOR EACH ROW EXECUTE FUNCTION atc_check_vote();

-- Operazione atomica e ripetibile, da invocare soltanto dal backend autorizzato.
CREATE OR REPLACE FUNCTION atc_close_match(target integer) RETURNS void LANGUAGE plpgsql AS $$
DECLARE already_closed boolean;
        complete boolean;
BEGIN
  SELECT ratings_closed INTO STRICT already_closed FROM atc_matches WHERE id = target FOR UPDATE;
  IF already_closed THEN RETURN; END IF;
  IF (SELECT count(*) FROM atc_appearances WHERE match_id = target) <> 8 THEN
    RAISE EXCEPTION 'Expected eight participants';
  END IF;
  UPDATE atc_appearances a SET rating_average = result.mean
  FROM (SELECT recipient, avg(score) AS mean
        FROM atc_votes WHERE match_id = target GROUP BY recipient) result
  WHERE a.match_id = target AND a.player_id = result.recipient;
  SELECT count(*) = 56 INTO complete FROM atc_votes WHERE match_id = target;
  IF complete THEN
    DELETE FROM atc_votes WHERE match_id = target;
  END IF;
  UPDATE atc_matches SET ratings_closed = true, ratings_reopenable = NOT complete WHERE id = target;
END $$;
REVOKE EXECUTE ON FUNCTION atc_close_match(integer) FROM PUBLIC;
-- Completa anche le gare con otto pagelle raccolte prima dell'aggiornamento.
SELECT atc_close_match(m.id) FROM atc_matches m
WHERE NOT m.ratings_closed AND (SELECT count(*) FROM atc_votes WHERE match_id=m.id)=56;
ALTER TABLE atc_appearances DROP COLUMN IF EXISTS rating_count;
COMMIT;
