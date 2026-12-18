import { neonQuery, readArchive } from '../../server/partite.mjs'

export async function onRequestGet({request, env}) {
  try {
    return await readArchive(request.url, neonQuery(env.DATABASE_URL))
  } catch {
    return Response.json({error:'archive_unavailable'},{status:503})
  }
}
