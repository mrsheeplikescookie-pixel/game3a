import type { GameKind } from '../shared/types.ts'
import { bomb, type BombState } from './bomb.ts'
import { hunt, type HuntState } from './hunt.ts'
import type { GameModule } from './module.ts'
import { rank, type RankState } from './rank.ts'
import { slack, type SlackState } from './slack.ts'

export type ModState = RankState | BombState | SlackState | HuntState

/** Thêm game mới: viết một GameModule rồi thêm một dòng ở đây. */
export const MODULES: Partial<Record<GameKind, GameModule<any>>> = { rank, bomb, slack, hunt }
