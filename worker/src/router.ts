import { AUTH_ERROR } from '../../src/features/auth/auth'
import { nowSeconds, readToken, type Context, type Env } from './context'
import { findSessionUserId } from './db/sessions'
import { loadMe } from './db/users'
import { error, json, readJson } from './http'
import * as auth from './routes/auth'
import * as baseRoute from './routes/base'
import * as battle from './routes/battle'
import * as characters from './routes/characters'
import * as craft from './routes/craft'
import * as debug from './routes/debug'
import * as exchange from './routes/exchange'
import * as favorite from './routes/favorite'
import * as gacha from './routes/gacha'
import * as loginBonus from './routes/loginBonus'
import * as mail from './routes/mail'
import * as mission from './routes/mission'
import * as party from './routes/party'
import * as settings from './routes/settings'
import * as stamina from './routes/stamina'
import * as tutorial from './routes/tutorial'
import type { Command } from './routes/types'

// 状態を変えるルートのmap
export const COMMANDS: Record<string, Command<unknown>> = {
  '/gacha/pull': gacha.pull,
  '/gacha/exchange': gacha.exchange,
  '/battle/result': battle.result,
  '/battle/skip': battle.skip,
  '/party': party.save,
  '/characters/enhance': characters.enhance,
  '/exchange': exchange.run,
  '/favorite': favorite.set,
  '/login-bonus': loginBonus.claim,
  '/mission': mission.claim,
  '/mail': mail.claim,
  '/stamina/recover': stamina.recover,
  '/base': baseRoute.run,
  '/craft': craft.craft,
  '/settings': settings.save,
  '/tutorial': tutorial.complete,
  '/debug/set': debug.set,
}

// ログイン済みで無いパスに来た。画面からは呼ばないので、Workers Logs に残して後で見る
function notFound(userId: string, path: string): Response {
  console.warn({ event: 'unknown_path', userId, path })
  return error(`not found: ${path}`, 404)
}

export async function route(request: Request, env: Env, path: string): Promise<Response> {
  const now = nowSeconds()
  const base = { db: env.DB, now, pepper: env.PASSWORD_PEPPER }

  if (path === '/auth/register' || path === '/auth/login') {
    if (request.method !== 'POST') return error('method not allowed', 405)
    const ctx: Context = { ...base, userId: '' } // まだ誰か分からない
    if (path === '/auth/register') return auth.register(request, ctx)

    // 総当たり対策。本番では CF-Connecting-IP が必ず付く
    const ip = request.headers.get('CF-Connecting-IP') ?? ''
    const { success } = await env.LOGIN_LIMITER.limit({ key: ip })
    if (!success) return error(AUTH_ERROR.tooManyAttempts, 429)
    return auth.login(request, ctx)
  }

  // ここから先はセッションが要る
  const token = readToken(request)
  const userId = token && (await findSessionUserId(env.DB, token, now))
  if (!userId || !token) return error('unauthorized', 401)

  const ctx: Context = { ...base, userId }

  if (path === '/auth/logout') {
    if (request.method !== 'POST') return error('method not allowed', 405)
    return auth.logout(token, ctx)
  }

  if (path === '/me') {
    if (request.method !== 'GET') return error('method not allowed', 405)
    return json(await loadMe(ctx))
  }

  // デバッグ用のコマンド
  if (path.startsWith('/debug/') && env.DEBUG !== '1') return notFound(userId, path)

  // COMMANDS[path] だと 'constructor' などの Object.prototype のキーも通る
  if (!Object.hasOwn(COMMANDS, path)) return notFound(userId, path)
  if (request.method !== 'POST') return error('method not allowed', 405)

  // 読む -> resolve -> 保存は、ユーザーごとの Durable Object で1本ずつ行う
  const body = await readJson(request)
  const queue = env.USER_QUEUE.get(env.USER_QUEUE.idFromName(userId))
  const res = await queue.run(userId, path, body)
  return new Response(res.body, { status: res.status, headers: { 'Content-Type': 'application/json' } })
}
