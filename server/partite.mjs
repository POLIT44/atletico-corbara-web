import { neon } from '@neondatabase/serverless'

// Una sola query per leggere risultati, totali e classifica allo stesso istante.
const archiveQuery = `
WITH totals AS (
  SELECT count(*)::int AS played,
    count(*) FILTER (WHERE scored > conceded)::int AS won,
    count(*) FILTER (WHERE scored = conceded)::int AS drawn,
    count(*) FILTER (WHERE scored < conceded)::int AS lost,
    coalesce(sum(scored),0) AS goals, coalesce(sum(conceded),0) AS against
  FROM atc_matches
), page AS (
  SELECT * FROM atc_matches ORDER BY played_on DESC, id DESC LIMIT $1 OFFSET $2
), scorers AS (
  SELECT p.id, p.name, sum(a.goals) AS goals FROM atc_appearances a
  JOIN atc_players p ON p.id=a.player_id GROUP BY p.id HAVING sum(a.goals)>0
), awards AS (
  SELECT player_id,count(*) AS value FROM atc_appearances WHERE is_mvp GROUP BY player_id
), helpers AS (
  SELECT player_id,sum(assists) AS value FROM atc_appearances GROUP BY player_id HAVING sum(assists)>0
)
SELECT json_build_object(
  'assistLeaders',coalesce((SELECT json_agg(json_build_object('name',name,'value',value) ORDER BY name) FROM helpers JOIN atc_players ON id=player_id WHERE value=(SELECT max(value) FROM helpers)),'[]'),
  'mvpLeaders',coalesce((SELECT json_agg(json_build_object('name',name,'value',value) ORDER BY name) FROM awards JOIN atc_players ON id=player_id WHERE value=(SELECT max(value) FROM awards)),'[]'),
  'stats', (SELECT row_to_json(t) FROM totals t),
  'leaders', coalesce((SELECT json_agg(s ORDER BY name,id) FROM scorers s WHERE goals=(SELECT max(goals) FROM scorers)), '[]'),
  'matches', coalesce((SELECT json_agg(json_build_object(
    'id', m.id, 'date', to_char(m.played_on,'YYYY-MM-DD'), 'opponent', m.opponent,
    'scored', m.scored, 'conceded', m.conceded,
    'closed', m.ratings_closed, 'goalAssists', m.goal_assists, 'goalEvents',m.goal_events,
    'players', coalesce((SELECT json_agg(json_build_object('id',p.id,'name', p.name, 'goals', a.goals, 'assists', a.assists,
      'mvp',a.is_mvp,'mean',CASE WHEN m.ratings_closed THEN a.rating_average END) ORDER BY a.slot)
      FROM atc_appearances a JOIN atc_players p ON p.id=a.player_id WHERE a.match_id=m.id), '[]')
  ) ORDER BY m.played_on DESC, m.id DESC) FROM page m), '[]')
) AS archive`

export function neonQuery(connection) {
  const sql = neon(connection)
  return (statement, params) => sql.query(statement, params)
}

export async function readArchive(url, query) {
  const params = new URL(url).searchParams
  if(params.get('view')==='ratings'){
    const players = await query(`
      SELECT p.id,p.name,
        round(avg(a.rating_average) FILTER (WHERE m.ratings_closed),2)::float AS mean,
        count(a.rating_average) FILTER (WHERE m.ratings_closed)::int AS matches
      FROM atc_players p JOIN atc_appearances a ON a.player_id=p.id
      JOIN atc_matches m ON m.id=a.match_id GROUP BY p.id
      ORDER BY mean DESC NULLS LAST,p.name,p.id`,[])
    return Response.json({players})
  }
  const page = Number(params.get('page') ?? 1)
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000)
    return Response.json({error:'invalid_page'},{status:400})
  const limit = params.get('view') === 'archive' ? 10 : 5
  const [result] = await query(archiveQuery, [limit,(page-1)*limit])
  return Response.json(result.archive)
}
