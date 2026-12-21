import type grammar from '../data/grammar.json';

export function numberTopics(groups: typeof grammar.groups) {
  let index = 0;
  return groups.map((group) => ({
    ...group,
    topics: group.topics.map((topic) => {
      const number = ++index;
      return { ...topic, number, id: `topic-${number}` };
    }),
  }));
}

export const practiceModes = ['中译英', '情景造句', '句子纠错'] as const;
export type PracticeMode = typeof practiceModes[number];

export function writingPrompt(topic: string, pattern: string, mode: PracticeMode): string {
  return `请当我的英语写作陪练，本次主题是「${topic}」，重点是「${pattern}」。请用日常美式英语设计${mode}练习。每次只出一题，先不要给答案。等我作答后，用中文解释关键语法，指出需要修改的地方，给出自然的参考表达和中文意思。接受符合题意的不同写法。最后问我是否继续。`;
}
