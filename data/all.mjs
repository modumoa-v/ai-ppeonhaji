// 얘기 전부. [질문, 짧은 이름, 네 사람 말, 내 말 셋, 맞을 때, 애매할 때, 헛다리일 때, 사람 함정]
import ONE from './talk.mjs';
import TWO from './talk2.mjs';
import THREE from './talk3.mjs';
import HUMAN from './human.mjs';
const trap = (s) => { const [name, line, more] = s.split('|'); return { name, line, more: more.split(' ').filter(Boolean) }; };
// 맨 끝 칸은 함정 후보 목록이다. 앞에서부터 그 주 답에 한 번도 안 나온 것을 쓴다
export const TALK = [...ONE.map((t, i) => [...t, [HUMAN[i]]]), ...TWO.map((t) => [...t.slice(0, 7), [trap(t[7])]]), ...THREE.map((t) => [...t.slice(0, 7), t[7].map(trap)])];
