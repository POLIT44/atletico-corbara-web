import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {administer} from '../server/admin.mjs'
import {readArchive} from '../server/partite.mjs'
const db=new PGlite()
try{
 await db.exec(await readFile('db/001_partite.sql','utf8'))
 const players=Array.from({length:8},(_,i)=>({name:'Test '+i,goals:Number(i===0),assists:Number(i===1)}))
 const input={action:'save',players,opponent:'Test',date:'2026-12-16',scored:1,conceded:0}
 const {id}=await administer(db,input)
 await administer(db,{...input,id,opponent:'Test modificata'})
 const roster=await administer(db,{action:'details',id})
 const query=async(s,p)=>(await db.query(s,p)).rows
 const read=async(search='')=>(await readArchive('http://localhost'+search,query)).json()
 await administer(db,{action:'mvp',id,playerId:roster[0].id})
 await administer(db,{...input,id})
 await assert.rejects(administer(db,{action:'mvp',id,playerId:999}))
 assert.equal((await read()).mvpLeaders[0].name,players[0].name)
 assert.equal((await read()).matches[0].players[0].mean,null)
 for(const voter of roster){
   await administer(db,{action:'vote',id,voter:voter.id,marks:roster.filter(p=>p.id!==voter.id).map(p=>({id:p.id,score:p.id===roster[2].id?9:7}))})
 }
 assert.equal((await read()).matches[0].closed,true)
 await assert.rejects(administer(db,{action:'reopen',id}),/locked/)
 const final=await administer(db,{action:'details',id})
 assert.equal(final[2].mean,9)
 assert.equal((await db.query('SELECT * FROM atc_votes')).rows.length,0)
 const archive=await (await readArchive('http://localhost',async(s,p)=>(await db.query(s,p)).rows)).json()
 assert.equal(archive.assistLeaders[0].name,players[1].name)
 assert.equal(archive.mvpLeaders[0].name,players[0].name)
 assert.equal(archive.matches[0].players[2].mean,9)
 assert.equal(Object.hasOwn(archive.matches[0].players[2],'votes'),false)
 const links=[{scorer:roster[0].id,goal:1,assist:roster[1].id}]
 await administer(db,{action:'goalAssists',id,links})
 await assert.rejects(administer(db,{action:'goalAssists',id,links:[...links,...links]}))
 assert.deepEqual((await read()).matches[0].goalAssists,links)
 await administer(db,{action:'mvp',id,playerId:roster[1].id})
 assert.deepEqual((await read()).mvpLeaders,[{name:players[1].name,value:1}])
 await administer(db,{action:'mvp',id,playerId:null})
 assert.deepEqual((await read()).mvpLeaders,[])
 const second=await administer(db,input)
 const ballot=score=>({action:'vote',id:second.id,voter:roster[0].id,marks:roster.slice(1).map(p=>({id:p.id,score}))})
 const results=await Promise.allSettled([administer(db,ballot(5)),administer(db,ballot(5))])
 assert.equal(results.filter(result=>result.status==='fulfilled').length,1)
 assert.equal(results.find(result=>result.status==='rejected').reason.message,'already_voted')
 await assert.rejects(administer(db,ballot(10)),/already_voted/)
 assert.equal((await read('?view=ratings')).players.find(p=>p.id===roster[2].id).mean,9)
 await administer(db,{action:'close',id:second.id})
 await assert.rejects(administer(db,ballot(10)),/closed/)
 const totals=(await read('?view=ratings')).players
 assert.deepEqual(totals.find(p=>p.id===roster[2].id),{id:roster[2].id,name:players[2].name,mean:7,matches:2})
 assert.equal(totals.find(p=>p.id===roster[0].id).matches,1)
 const state=async id=>(await administer(db,{action:'list'})).matches.find(m=>m.id===id)
 assert.equal((await state(second.id)).reopenable,true)
 await administer(db,{action:'reopen',id:second.id})
 assert.equal((await state(second.id)).closed,false)
 assert.equal((await read('?view=ratings')).players.find(p=>p.id===roster[2].id).mean,9)
 await assert.rejects(administer(db,ballot(10)),/already_voted/)
 for(const voter of roster.slice(1)){
   await administer(db,{action:'vote',id:second.id,voter:voter.id,marks:roster.filter(p=>p.id!==voter.id).map(p=>({id:p.id,score:8.5}))})
 }
 assert.equal((await state(second.id)).reopenable,false)
 assert.equal((await state(second.id)).closed,true)
 assert.equal((await administer(db,{action:'details',id:second.id}))[2].mean,8)
 await assert.rejects(administer(db,{action:'reopen',id:second.id}),/locked/)
 const open=await administer(db,input)
 await administer(db,{action:'vote',id:open.id,voter:roster[0].id,marks:roster.slice(1).map(p=>({id:p.id,score:5}))})
 await administer(db,{action:'delete',id:open.id})
 assert.equal((await db.query('SELECT * FROM atc_votes')).rows.length,0)
 await administer(db,{action:'delete',id})
 assert.equal((await read()).stats.played,1)
 assert.equal((await read('?view=ratings')).players.find(p=>p.id===roster[2].id).mean,8)
 assert.equal((await administer(db,{action:'list'})).names.length,8)
 assert.equal(archive.leaders[0].name,players[0].name)
 const ordered=[{scorer:3,assist:2},{scorer:0,assist:null},{scorer:3,assist:1}]
 const game=await administer(db,{...input,scored:3,players:players.map(({name})=>({name})),goalRows:ordered})
 const saved=(await read()).matches.find(match=>match.id===game.id)
 assert.deepEqual(saved.goalEvents,ordered.map(({scorer,assist})=>({scorer:roster[scorer].id,assist:assist===null?null:roster[assist].id})))
 assert.equal(saved.players[3].goals,2)
 assert.equal(saved.players[2].assists,1)
 await assert.rejects(administer(db,{...input,id:game.id,scored:3,goalRows:[...ordered.slice(0,2),{scorer:3,assist:3}]}))
 console.log('OK: inserimento, modifica, 56 voti, chiusura e classifiche')
}finally{await db.close()}
