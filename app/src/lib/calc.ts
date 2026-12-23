// Сколько нужно: плитка и полы в метрах с запасом, обои в рулонах. Перенесено из src31/calc.js, здесь только расчёт.
import { nf, plural } from './text.ts';
import type { Item } from './types.ts';

export type CalcKind = 'tile' | 'poly' | 'roll';
export type Where = 'floor' | 'walls' | 'area' | 'room' | 'wall';
export type Field = 'len' | 'wid' | 'hgt' | 'gap' | 'area' | 'wall' | 'gapw' | 'rap';
export type Values = Partial<Record<Field, number | null>>;
/** big: итог крупно, sub: плитки или рулон, how: как посчитали, note: что уйдёт в заявку */
export type Result = { qty: number; big: string; sub: string; how: string; note: string } | { err: string };
type Size = [number, number];

export const FIELDS_OF: Record<Where, Field[]> = {
	floor: ['len', 'wid'], walls: ['len', 'wid', 'hgt', 'gap'], area: ['area'],
	room: ['len', 'wid', 'hgt', 'gapw', 'rap'], wall: ['wall', 'hgt', 'rap']
};
const list = (v: string[] | string | undefined) => ([] as string[]).concat(v || []);

export function num(v: unknown): number | null {
	const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
	return isFinite(n) && n > 0 ? n : null;
}
function size(s: string, rx: RegExp): Size | null {
	const m = rx.exec(s), a = m && num(m[1]), b = m && num(m[2]);
	return a && b ? [a, b] : null;
}
/** размеры рулона коллекции: «1,06 × 10,05 м» */
export const rollsOf = (item: Pick<Item, 'f'>): Size[] =>
	list(item.f.size).map((s) => size(s, /(\d+[.,]\d+)\s*×\s*(\d+[.,]\d+)\s*м(?![а-я])/)).filter((r) => r !== null);
/** размер плитки в мм, когда он у коллекции один */
function tileSize(item: Pick<Item, 'f'>): Size | null {
	const all = list(item.f.size), a = all.length === 1 ? size(all[0] + ' мм', /(\d+(?:[.,]\d+)?)\s*[×xх]\s*(\d+(?:[.,]\d+)?)\s*мм/) : null;
	return a && a[0] >= 20 && a[1] >= 20 ? a : null;
}

export function calcKind(item: Pick<Item, 's' | 'f'>): CalcKind | null {
	if (item.s === 'plitka') return 'tile';
	if (item.s === 'poly') return 'poly';
	return item.s === 'oboi' && item.f.mural !== 'Да' && rollsOf(item).length ? 'roll' : null;
}
/** линолеум отрезают от рулона: запас считается иначе */
export const isLino = (item: Pick<Item, 's' | 'f'>) => item.s === 'poly' && list(item.f.kind).every((k) => k === 'Линолеум');
export const hasDecor = (item: Pick<Item, 's' | 'f'>) => item.s === 'plitka' && list(item.f.kind).includes('Декор и бордюр');

const NO_WALL = { err: 'Проёмов получилось больше, чем стен: проверьте размеры.' };

export function meters(item: Pick<Item, 's' | 'f'>, where: Where, v: Values, diag: boolean): Result | null {
	const kind = calcKind(item);
	let base: number, how: string, room: string;
	if (where === 'area') {
		if (!v.area) return null;
		base = v.area;
		how = `Площадь ${nf(base)} м²`;
		room = `площадь ${nf(base)} м²`;
	} else if (where === 'floor') {
		if (!v.len || !v.wid) return null;
		base = v.len * v.wid;
		how = `Пол ${nf(v.len)} × ${nf(v.wid)} м = ${nf(base)} м²`;
		room = `пол ${nf(v.len)} × ${nf(v.wid)} м`;
	} else {
		if (!v.len || !v.wid || !v.hgt) return null;
		const per = 2 * (v.len + v.wid);
		base = per * v.hgt - (v.gap || 0);
		how = `Стены: периметр ${nf(per)} м × ${nf(v.hgt)} м${v.gap ? ` минус проёмы ${nf(v.gap)} м²` : ''} = ${nf(Math.max(base, 0))} м²`;
		room = `стены ${nf(v.len)} × ${nf(v.wid)} м, высота ${nf(v.hgt)} м${v.gap ? `, без проёмов ${nf(v.gap)} м²` : ''}`;
	}
	if (base <= 0) return NO_WALL;
	if (base > 3000) return { err: 'Это больше 3000 м²: такой объём менеджер посчитает отдельно.' };
	if (isLino(item)) {
		const need = where === 'floor' ? (v.len! + 0.1) * (v.wid! + 0.1) : base, qty = Math.ceil(need * 10 - 1e-9) / 10;
		return { qty, big: nf(qty) + ' м²', sub: '', how: how + ', плюс по 10 см на подрезку по длине и ширине.', note: room + ', с подрезкой' };
	}
	const pct = diag ? 15 : kind === 'tile' ? 10 : 7, need = base * (1 + pct / 100);
	let qty = Math.ceil(need * 10 - 1e-9) / 10, sub = '';
	const ts = kind === 'tile' ? tileSize(item) : null;
	if (ts) {
		// считаем целыми плитками: метры в заявке ровно столько, сколько лягут плитки
		const one = (ts[0] * ts[1]) / 1e6, pieces = Math.ceil(need / one - 1e-9);
		qty = Math.round(pieces * one * 100) / 100;
		// размер плитки пишут как на коробке: 600 × 1200, без пробела в тысячах
		sub = `${pieces} ${plural(pieces, 'плитка', 'плитки', 'плиток')} ${String(ts[0]).replace('.', ',')} × ${String(ts[1]).replace('.', ',')} мм`;
	}
	return {
		qty, sub, big: nf(qty) + ' м²',
		how: `${how}, плюс ${pct}% ${kind === 'tile' ? 'на подрезку и бой' : 'на подрезку'}.`,
		note: `${room}, ${diag ? 'по диагонали' : 'прямая укладка'}, запас ${pct}%`
	};
}

export function rolls(rs: Size, where: Where, v: Values): Result | null {
	let width: number, how: string, room: string;
	if (where === 'room') {
		if (!v.len || !v.wid || !v.hgt) return null;
		const per = 2 * (v.len + v.wid);
		width = per - (v.gapw || 0);
		how = `Периметр ${nf(per)} м${v.gapw ? ` минус проёмы ${nf(v.gapw)} м` : ''}`;
		room = `комната ${nf(v.len)} × ${nf(v.wid)} м, высота ${nf(v.hgt)} м${v.gapw ? `, без проёмов ${nf(v.gapw)} м` : ''}`;
	} else {
		if (!v.wall || !v.hgt) return null;
		width = v.wall;
		how = `Стена ${nf(v.wall)} м`;
		room = `стена ${nf(v.wall)} × ${nf(v.hgt)} м`;
	}
	if (width <= 0) return NO_WALL;
	if (v.hgt > 6) return { err: 'Стены выше 6 метров: такой объём менеджер посчитает отдельно.' };
	const strip = v.hgt + 0.1 + (v.rap || 0) / 100, perRoll = Math.floor(rs[1] / strip + 1e-9);
	if (perRoll < 1) return { err: 'Полоса выходит длиннее рулона: менеджер подскажет, как быть.' };
	const strips = Math.ceil(width / rs[0] - 1e-9), n = Math.ceil(strips / perRoll);
	if (n > 500) return { err: 'Это больше 500 рулонов: такой объём менеджер посчитает отдельно.' };
	const st = (k: number) => k + ' ' + plural(k, 'полоса', 'полосы', 'полос');
	return {
		qty: n, big: n + ' ' + plural(n, 'рулон', 'рулона', 'рулонов'), sub: `рулон ${nf(rs[0])} × ${nf(rs[1])} м`,
		how: `${how}: ${st(strips)} по ${nf(strip)} м с запасом на подрезку${v.rap ? ' и раппорт' : ''}, из рулона выходит ${st(perRoll)}.`,
		note: room + (v.rap ? `, раппорт ${nf(v.rap)} см` : '')
	};
}
