import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {readArchive} from '../server/partite.mjs'

const db = new PGlite()
const query = async(sql,params)=>(await db.query(sql,params)).rows
const archive = async(search='')=>(await readArchive('http://localhost/api/partite'+search,query)).json()
try {
  const schema = await readFile('db/001_partite.sql','utf8')
  await db.exec(schema)
  await db.exec(schema)
  assert.equal((await archive()).stats.played,0)
  await db.exec(`
    INSERT INTO atc_players(name) SELECT 'Player '||n FROM generate_series(1,8) n;
    INSERT INTO atc_matches(played_on,opponent,scored,conceded)
      SELECT '2026-01-01'::date+n,'Team '||n,n%3,1 FROM generate_series(1,12) n;
    INSERT INTO atc_appearances(match_id,player_id,slot,goals,assists)
      SELECT m.id,p.id,p.id,(p.id<=m.scored)::int,(p.id=8 AND m.scored>0)::int
      FROM atc_matches m CROSS JOIN atc_players p;
    INSERT INTO atc_votes VALUES (12,1,2,7),(12,3,2,8),(12,2,1,6);
  `)
  for (const values of ['(12,1,1,9)','(12,1,2,4)','(12,9,2,8)','(12,1,9,7)'])
    await assert.rejects(db.exec('INSERT INTO atc_votes VALUES '+values))
  const recent = await archive()
  assert.deepEqual(recent.matches.map(m=>m.id),[12,11,10,9,8])
  assert.deepEqual(recent.stats,{played:12,won:4,drawn:4,lost:4,goals:12,against:12})
  assert.equal(recent.leaders[0].goals,8)
  assert.equal(recent.matches[0].players.length,8)
  assert.equal((await archive('?view=archive')).matches.length,10)
  assert.deepEqual((await archive('?view=archive&page=2')).matches.map(m=>m.id),[2,1])
  await db.exec('SELECT atc_close_match(12); SELECT atc_close_match(12);')
  assert.deepEqual(await query('SELECT rating_average::float AS mean FROM atc_appearances WHERE match_id=12 AND player_id IN (1,2,3) ORDER BY player_id'),
    [{mean:6},{mean:7.5},{mean:null}])
  assert.equal((await query('SELECT count(*)::int AS n FROM atc_votes'))[0].n,3)
  await assert.rejects(db.exec('INSERT INTO atc_votes VALUES (12,1,2,8)'))
  console.log('Archivio, statistiche e chiusura pagelle verificati.')
} finally { await db.close() }
