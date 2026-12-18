import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { testi } from '../src/testi.ts'

const url = 'http://127.0.0.1:5174/'
const browser = await chromium.launch({channel: 'msedge', headless: true})
try {
  await mkdir('.verifica', {recursive:true})
  for (const [width,height] of [[1440,900],[390,844],[768,1024],[320,640],[1280,720]]) {
    const page = await browser.newPage({viewport:{width,height}, hasTouch:width<=640, reducedMotion:'reduce'})
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => {if(r.status()>=400) errors.push(r.url())})
    await page.goto(url)
    await page.locator('.intro').waitFor()
    assert.equal(await page.title(),testi.sito.nome)
    assert.equal(await page.locator('meta[name=description]').getAttribute('content'),testi.sito.descrizione)
    assert.equal(await page.locator('.intro p').textContent(),testi.copertina.motto)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('.slide')].map(img => img.decode()))
    })
    assert.equal(await page.locator('.active').getAttribute('src'),'/campo.jpg')
    await page.screenshot({path:'.verifica/home-'+width+'.jpg',quality:86})
    const click = label => page.getByRole('button',{name:label,exact:true}).click()
    const hero = page.locator('.hero')
    if(width<=640){
      const session=await page.context().newCDPSession(page)
      const swipe=async(from,to)=>{
        const point=x=>[{x,y:height/2}]
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(from)})
        await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(to)})
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }
      await swipe(230,70)
      await hero.locator('.cerchio.active').waitFor()
      await swipe(70,230)
      await hero.locator('.campo.active').waitFor()
      await session.detach()
    }
    await hero.getByRole('button',{name:testi.comandi.successiva}).click()
    assert.equal(await page.locator('.active').getAttribute('src'),'/cerchio.jpg')
    await hero.getByRole('button',{name:testi.comandi.precedente}).click()
    await click(testi.accesso.pulsante)
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.discover').click()
    await page.waitForURL('**/#storia')
    await page.waitForFunction(()=>window.scrollY > 50)
    const capture = async (target,name) => {
      await target.evaluate(async el=>Promise.all([...el.querySelectorAll('img')].map(img=>img.decode())))
      await target.screenshot({path:'.verifica/'+name+'-'+width+'.jpg',quality:86})
    }
    const local = page.locator('#corbara')
    await page.goto(url+'#corbara')
    await page.waitForFunction(()=>Math.abs(document.querySelector('#corbara').getBoundingClientRect().top-document.querySelector('header').offsetHeight)<2)
    await capture(local,'corbara')
    await local.getByRole('button',{name:testi.comandi.successiva}).click()
    assert.equal(await local.locator('figcaption span').textContent(),testi.territorio.panorami[1])
    for (const id of ['partite','squadra','musica','merchandising','home']) {
      const name = testi.menu[id]
      if(width<=850) await click(testi.comandi.menu)
      const link = page.locator('nav [href="#'+id+'"]')
      assert.equal(await link.textContent(),name)
      await link.click()
      await page.waitForURL('**/#'+id)
      await page.locator('nav [aria-current][href="#'+id+'"]').waitFor({state:'attached'})
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),name+' overflow '+width)
      if(id==='partite'){
        await page.locator('.team-record').waitFor()
        if(width<=640){
          const tops=await page.locator('.team-record dt').evaluateAll(items=>items.map(el=>el.offsetTop))
          assert.deepEqual(tops,[tops[0],tops[0],tops[0],tops[0],tops[4],tops[4]])
          assert.ok(tops[4]>tops[0])
        }
        assert.ok(await page.locator('.match-row').count() <= 5)
        await click(testi.partite.storico)
        await page.getByRole('heading',{name:testi.partite.storico}).waitFor()
        assert.ok(await page.locator('.match-row').count() <= 10)
        await click(testi.partite.torna)
        await page.getByRole('heading',{name:testi.partite.ultime}).waitFor()
        await capture(page.locator('.matches'),'partite')
      }
      if(id==='musica'){
        await capture(page.locator('.radio'),'radio')
        assert.equal(await page.locator('.tracks a').count(),testi.musica.tracce.length)
        const track = page.locator('.tracks a').first()
        assert.match(await track.getAttribute('href'),/^https:\/\/open\.spotify\.com\//)
        await click(testi.musica.servizi[1])
        assert.match(await track.getAttribute('href'),/^https:\/\/music\.apple\.com\//)
        await click(testi.musica.episodi[1])
        await capture(page.locator('.radio'),'radio2')
        assert.equal(await page.locator('.tracks').count(),0)
        await click(testi.musica.episodi[0])
        await page.locator('.radio .discover').click()
        await page.waitForFunction(()=>window.scrollY > 50)
      }
      if(id==='merchandising'){
        await capture(page.locator('.store'),'borsa')
        await click(testi.merchandising.ingrandisci)
        await page.locator('.zoom[open]').waitFor()
        await page.keyboard.press('Escape')
      }
      if(id==='squadra') {
        const rows = () => page.locator('.pitch[aria-hidden="false"] .row').evaluateAll(lines=>lines.map(l=>l.children.length))
        assert.deepEqual(await rows(),[1,3,3,1])
        await click(testi.squadra.successiva)
        await page.getByText('3-2-2',{exact:true}).waitFor()
        assert.deepEqual(await rows(),[2,2,3,1])
        await capture(page.locator('.lineups'),'alternativa')
        await click(testi.squadra.precedente)
        await page.getByText('3-3-1',{exact:true}).waitFor()
        if(width<900) await click(testi.squadra.medie)
        await page.locator('.roster-ratings h2').waitFor()
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        if(width<900) await click(testi.squadra.formazioniTitolo)
        await page.screenshot({path:'.verifica/squadra-'+width+'.jpg',fullPage:true})
      }
    }
    assert.deepEqual(errors,[])
    console.log(width,height,'OK')
    await page.close()
  }
  const context=await browser.newContext()
  const players=Array.from({length:8},(_,i)=>({id:i+1,name:'Test '+i,goals:0,assists:0,mean:null,mvp:false}))
  const game={id:1,date:'2026-12-18',opponent:'Test',scored:0,conceded:0,closed:false,goalEvents:[],goalAssists:[]}
  let submissions=0
  await context.route('**/api/access',route=>route.fulfill({json:{user:{name:'Test',email:'test@example.test',admin:true,playerId:1}}}))
  await context.route('**/api/admin',route=>{
    const {action}=route.request().postDataJSON()
    if(action==='vote')submissions++
    if(action==='close' || action==='reopen')game.closed=game.reopenable=action==='close'
    const responses={pending:submissions || game.closed?[]:[{id:1}],list:{matches:[game],names:players.map(p=>p.name)},details:players,vote:{id:1},close:{id:1},reopen:{id:1}}
    return route.fulfill({json:responses[action]})
  })
  const editor=await context.newPage()
  await editor.goto(url+'#partite?partita=1')
  await editor.getByRole('slider').first().waitFor()
  const ballot=await context.newPage()
  await ballot.goto(url+'#partite?pagelle=1')
  await ballot.getByRole('slider').first().waitFor()
  for(const slider of await ballot.getByRole('slider').all())await slider.press('Space')
  await ballot.getByRole('button',{name:testi.admin.vota,exact:true}).click()
  await ballot.waitForURL('**/#partite')
  await editor.getByText('Votazioni ancora aperte',{exact:true}).waitFor()
  assert.equal(await editor.getByRole('slider').count(),0)
  await editor.reload()
  await editor.getByText('Votazioni ancora aperte',{exact:true}).waitFor()
  assert.equal(await editor.getByRole('slider').count(),0)
  await ballot.goto(url+'#partite?pagelle=1')
  await ballot.waitForURL('**/#partite')
  assert.equal(submissions,1)
  editor.once('dialog',dialog=>dialog.accept())
  await editor.getByRole('button',{name:testi.admin.chiudi,exact:true}).click()
  await editor.getByRole('button',{name:testi.admin.riapri,exact:true}).click()
  await editor.getByText('Votazioni ancora aperte',{exact:true}).waitFor()
  assert.equal(await editor.getByRole('slider').count(),0)
  game.closed=true
  game.reopenable=false
  await editor.reload()
  await editor.locator('.atc-admin table').waitFor()
  assert.equal(await editor.getByRole('button',{name:testi.admin.riapri,exact:true}).count(),0)
  assert.equal(await editor.getByRole('button',{name:testi.admin.chiudi,exact:true}).count(),0)
  await context.close()
  console.log('Pagella unica, seconda scheda, ricaricamento e link diretto OK')
} finally { await browser.close() }
