export async function administer(db, input) {
  return db.transaction(async tx=>{
    const rows = async(s,p=[]) => (await tx.query(s,p)).rows
    const {action,id}=input
    if(action==='list') return {
      matches:await rows("SELECT id,played_on::text AS date,opponent,scored,conceded,ratings_closed AS closed,ratings_reopenable AS reopenable,goal_assists AS \"goalAssists\",goal_events AS \"goalEvents\" FROM atc_matches ORDER BY played_on DESC,id DESC"),
      names:(await rows('SELECT name FROM atc_players ORDER BY name')).map(p=>p.name)
    }
    if(action==='details') return rows('SELECT p.id,p.name,a.goals,a.assists,a.is_mvp AS mvp,a.rating_average::float AS mean FROM atc_appearances a JOIN atc_players p ON p.id=a.player_id WHERE match_id=$1 ORDER BY slot',[id])
    if(action==='votingStatus') return rows(`SELECT p.name FROM atc_appearances a JOIN atc_players p ON p.id=a.player_id
      JOIN atc_matches m ON m.id=a.match_id WHERE a.match_id=$1 AND (NOT m.ratings_closed OR m.ratings_reopenable)
      AND NOT EXISTS (SELECT 1 FROM atc_votes v WHERE v.match_id=a.match_id AND v.voter=a.player_id)
      ORDER BY a.slot`,[id])
    if(action==='goalAssists'){
      const {links}=input
      if(!(await rows('SELECT id FROM atc_matches WHERE id=$1 FOR UPDATE',[id])).length || !Array.isArray(links)) throw Error('match')
      const players=await rows('SELECT player_id AS id,goals,assists FROM atc_appearances WHERE match_id=$1',[id])
      if(validGoalAssists(links,players).length!==links.length) throw Error('assists')
      await rows('UPDATE atc_matches SET goal_assists=$2::jsonb WHERE id=$1',[id,JSON.stringify(links)])
      return {id}
    }
    if(action==='delete'){
      const match=await rows('SELECT id FROM atc_matches WHERE id=$1 FOR UPDATE',[id])
      if(!match.length) throw Error('missing_match')
      await rows('DELETE FROM atc_votes WHERE match_id=$1',[id])
      await rows('DELETE FROM atc_appearances WHERE match_id=$1',[id])
      await rows('DELETE FROM atc_matches WHERE id=$1',[id])
      return {id}
    }
    if(action==='mvp'){
      const {playerId}=input
      if(!(await rows('SELECT id FROM atc_matches WHERE id=$1 FOR UPDATE',[id])).length) throw Error('match')
      await rows('UPDATE atc_appearances SET is_mvp=false WHERE match_id=$1 AND is_mvp',[id])
      if(playerId!==null){
        const selected=await rows('UPDATE atc_appearances SET is_mvp=true WHERE match_id=$1 AND player_id=$2 RETURNING player_id',[id,playerId])
        if(!selected.length) throw Error('participant')
      }
      return {id}
    }
    if(action==='close'){await rows('SELECT atc_close_match($1)',[id]);return {id}}
    if(action==='reopen'){
      const reopened=await rows('UPDATE atc_matches SET ratings_closed=false,ratings_reopenable=false WHERE id=$1 AND ratings_closed AND ratings_reopenable RETURNING id',[id])
      if(!reopened.length)throw Error('locked')
      await rows('UPDATE atc_appearances SET rating_average=NULL WHERE match_id=$1',[id])
      return {id}
    }
    if(action==='vote'){
      const {voter,marks}=input
      const [match]=await rows('SELECT ratings_closed FROM atc_matches WHERE id=$1 FOR UPDATE',[id])
      if(!match || match.ratings_closed)throw Error('closed')
      if((await rows('SELECT 1 FROM atc_votes WHERE match_id=$1 AND voter=$2 LIMIT 1',[id,voter])).length)throw Error('already_voted')
      if(!Array.isArray(marks)||marks.length!==7||new Set(marks.map(m=>m.id)).size!==7) throw Error('seven')
      for(const m of marks){
        if(!Number.isFinite(m.score)||m.score<4||m.score>10||!Number.isInteger(2*m.score))throw Error('score')
        await rows('INSERT INTO atc_votes VALUES ($1,$2,$3,$4)',[id,voter,m.id,m.score])
      }
      await rows('SELECT atc_close_match($1) WHERE (SELECT count(*) FROM atc_votes WHERE match_id=$1)=56',[id])
      return {id}
    }
    if(action!=='save')throw Error('action')
    const {date,opponent,scored,conceded,goalRows}=input
    let {players}=input
    const natural=n=>Number.isSafeInteger(n)&&n>=0
    if(goalRows!==undefined){
      if(!Array.isArray(players)||players.length!==8||!Array.isArray(goalRows)||goalRows.length!==scored||
        goalRows.some(g=>!g||!Number.isInteger(g.scorer)||g.scorer<0||g.scorer>=8||
          (g.assist!==null&&(!Number.isInteger(g.assist)||g.assist<0||g.assist>=8||g.assist===g.scorer))))throw Error('invalid')
      players=players.map((p,i)=>({...p,goals:goalRows.filter(g=>g.scorer===i).length,assists:goalRows.filter(g=>g.assist===i).length}))
    }
    if(!Array.isArray(players)||players.length!==8||new Set(players.map(p=>p.name.trim().toLowerCase())).size!==8||
      !opponent.trim()||![scored,conceded].every(natural)||players.some(p=>!p.name.trim()||![p.goals,p.assists].every(natural))||
      ['goals','assists'].some(key=>players.reduce((n,p)=>n+p[key],0)>scored))throw Error('invalid')
    const fields=[date,opponent.trim(),scored,conceded]
    const match=id ? (await rows('UPDATE atc_matches SET played_on=$1,opponent=$2,scored=$3,conceded=$4 WHERE id=$5 RETURNING id,ratings_closed', [...fields,id]))[0]
      :(await rows('INSERT INTO atc_matches(played_on,opponent,scored,conceded) VALUES ($1,$2,$3,$4) RETURNING id',fields))[0]
    const locked=match.ratings_closed||(await rows('SELECT 1 FROM atc_votes WHERE match_id=$1 LIMIT 1',[match.id])).length
    const [previousMvp]=await rows('SELECT player_id FROM atc_appearances WHERE match_id=$1 AND is_mvp',[match.id])
    if(!locked)await rows('DELETE FROM atc_appearances WHERE match_id=$1',[match.id])
    const playerIds=[]
    for(const [i,p] of players.entries()){
      const name=p.name.trim()
      const player=(await rows('SELECT id FROM atc_players WHERE lower(name)=lower($1) ORDER BY id LIMIT 1',[name]))[0]||
        (await rows('INSERT INTO atc_players(name) VALUES($1) RETURNING id',[name]))[0]
      playerIds.push(player.id)
      if(locked){
        if(!(await rows('UPDATE atc_appearances SET goals=$3,assists=$4 WHERE match_id=$1 AND player_id=$2 RETURNING slot',[match.id,player.id,p.goals,p.assists])).length)throw Error('locked')
      }else await rows('INSERT INTO atc_appearances(match_id,player_id,slot,goals,assists,is_mvp) VALUES($1,$2,$3,$4,$5,$6)',[match.id,player.id,i+1,p.goals,p.assists,player.id===previousMvp?.player_id])
    }
    if(goalRows!==undefined){
      const events=goalRows.map(g=>({scorer:playerIds[g.scorer],assist:g.assist===null?null:playerIds[g.assist]}))
      await rows("UPDATE atc_matches SET goal_events=$2::jsonb,goal_assists='[]' WHERE id=$1",[match.id,JSON.stringify(events)])
    }else if(id){
      const [saved]=await rows('SELECT goal_assists FROM atc_matches WHERE id=$1',[id])
      const current=await rows('SELECT player_id AS id,goals,assists FROM atc_appearances WHERE match_id=$1',[id])
      const links=validGoalAssists(saved.goal_assists,current)
      if(links.length!==saved.goal_assists.length)
        await rows('UPDATE atc_matches SET goal_assists=$2::jsonb WHERE id=$1',[id,JSON.stringify(links)])
    }
    return {id:match.id}
  })
}

function validGoalAssists(links,players){
  const roster=new Map(players.map(player=>[player.id,player]))
  const filled=new Set()
  return links.filter(({scorer,goal,assist})=>{
    const key=scorer+':'+goal
    const provider=roster.get(assist)
    if(scorer===assist||!Number.isInteger(goal)||goal<1||!(goal<=(roster.get(scorer)?.goals??0))||
      !provider?.assists||filled.has(key)) return false
    provider.assists--
    filled.add(key)
    return true
  })
}
