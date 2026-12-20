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

export function writingPrompt(topic: string): string {
  return `请当我的英语造句和中译英陪练。我想练的语法点是：${topic}。每次只出一道短题，在造句和中译英之间切换。等我作答后再给参考答案：用中文指出最影响理解的错误，简单解释原因，再给一个更自然的英文说法。然后问我要不要继续下一题。`;
}
