import { buildSearchIndex, filterMusicList } from './filter';

import type { MusicItem } from '@/types';

function song(title: string, artist = '', album = ''): MusicItem {
    return {
        id: title,
        platform: 'test',
        title,
        artist,
        album,
        artwork: '',
        duration: 0,
    };
}

it.each([
    'lüxing',
    'lvxing',
    'LÜXING',
    'ＬＶＸＩＮＧ',
    'Ｌüｘｉｎｇ',
    'lu\u0308xing',
    'ＬＵ\u0308ＸＩＮＧ',
    'lü',
    'lx',
])('用 %s 搜到旅行', query => {
    const trip = song('旅行');
    const index = buildSearchIndex([trip, song('行走')]);
    expect(filterMusicList(index, query)).toEqual([trip]);
});

it('只对汉字拼音兼容 ü 与 v，混排的原文仍然区分两者', () => {
    const umlaut = song('🎵München旅行');
    const latinV = song('🎵Mvnchen旅行');
    const index = buildSearchIndex([umlaut, latinV]);
    expect(filterMusicList(index, '🎵MU\u0308NCHENlvxing')).toEqual([umlaut]);
    expect(filterMusicList(index, 'mvnchenlüxing')).toEqual([latinV]);
    expect(filterMusicList(index, 'MÜNCHEN')).toEqual([umlaut]);
    expect(filterMusicList(index, 'mvnchen')).toEqual([latinV]);
});

it('歌名本身是拉丁字母时，保留原拼写', () => {
    const umlaut = song('ＬＵ\u0308ＸＩＮＧ');
    const latinV = song('lvxing');
    const index = buildSearchIndex([umlaut, latinV]);
    expect(filterMusicList(index, 'lüxing')).toEqual([umlaut]);
    expect(filterMusicList(index, 'lvxing')).toEqual([latinV]);
});

it('原文、全拼和首字母可分词组合，保留列表顺序', () => {
    const first = song('重庆', '吕布', '音乐');
    const last = song('重庆旅行', '吕布', '音乐');
    const list = [first, song('重庆', '小林', '音乐'), last];
    const index = buildSearchIndex(list);
    expect(filterMusicList(index, ' 重庆　LÜBU  yy ')).toEqual([first, last]);
    expect(filterMusicList(index, 'chongqing LB 音乐')).toEqual([first, last]);
    expect(filterMusicList(index, '   ')).toEqual(list);
});

it('字段截断保留完整的代理对，不留下半个字符', () => {
    const fits = song('a'.repeat(254) + '🎵');
    const cut = song('a'.repeat(255) + '🎵');
    const index = buildSearchIndex([fits, cut]);
    expect(filterMusicList(index, '🎵')).toEqual([fits]);
    expect(filterMusicList(buildSearchIndex([cut]), '\uD83C')).toEqual([]);
});
