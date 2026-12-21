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

interface Exercise {
  question: string;
  answer: string;
  note: string;
}

export function practiceSet(topic: typeof grammar.groups[number]['topics'][number]) {
  const { lesson, writing, example, translation } = topic;
  const exercises: Record<PracticeMode, Exercise[]> = {
    中译英: [
      { question: translation, answer: example, note: topic.rule },
      ...lesson.rows.map(({ zh, en, label }) => ({ question: zh, answer: en, note: label + ' · ' + topic.rule })),
    ],
    情景造句: [{ question: writing.task, answer: writing.en, note: writing.zh }],
    句子纠错: [{ question: lesson.wrong, answer: lesson.right, note: lesson.reason }],
  };
  return { hint: lesson.pattern, exercises };
}

export function writingPrompt(topic: string, mode: PracticeMode): string {
  return `请当我的英语写作陪练，围绕「${topic}」出一道新的${mode}题。每次只出一题，先不要给答案。等我作答后，用中文解释关键语法，指出需要修改的地方，给出自然的参考表达和中文意思。接受符合题意的不同写法。最后问我是否继续。`;
}
