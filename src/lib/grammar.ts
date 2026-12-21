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

export function writingPrompt(topic: string, pattern: string): string {
  return `请当我的英语写作陪练，本次主题是「${topic}」，重点是「${pattern}」。请围绕日常美式英语，依次轮换中译英、情景造句和句子纠错。每次只出一题，先不要给答案。等我作答后，用中文解释关键语法，指出需要修改的地方，给出自然的参考表达和中文意思。接受符合题意的不同写法。讲解后问我是否继续，我同意后再出下一种题。`;
}
