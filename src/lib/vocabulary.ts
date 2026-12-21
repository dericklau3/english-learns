import data from '../data/vocabulary.json';

export interface Word {
  word: string;
  gloss: string;
  examples: { en: string; zh: string }[];
}

export interface VocabularyGroup {
  id: number;
  scene: string;
  audioLabel: 'listen' | 'lookup';
  words: Word[];
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

// 在生成静态页面时检查数据，避免发布无效的锚点或空白的朗读按钮。
function loadGroups(): VocabularyGroup[] {
  if (!Array.isArray(data) || !data.length) {
    throw new Error('vocabulary.json 至少需要一个词组');
  }
  const ids = new Set<number>();

  return data.map(({ id, scene, audioLabel, words }) => {
    if (!Number.isSafeInteger(id) || id < 1 || ids.has(id)) {
      throw new Error(`词汇组 id 必须是唯一的正整数，当前值为 ${id}`);
    }
    ids.add(id);
    if (!hasText(scene) || !Array.isArray(words) || !words.length) {
      throw new Error(`第 ${id} 组缺少场景名或词条`);
    }
    if (words.length > 20) {
      throw new Error(`第 ${id} 组有 ${words.length} 个词条，每组最多 20 个`);
    }
    if (audioLabel !== 'listen' && audioLabel !== 'lookup') {
      throw new Error(`第 ${id} 组的 audioLabel 只能是 listen 或 lookup`);
    }

    for (const [index, { word, gloss, examples }] of words.entries()) {
      const entry = `第 ${id} 组第 ${index + 1} 个词`;
      if (!hasText(word) || !hasText(gloss)) {
        throw new Error(`${entry} 缺少英文或中文释义`);
      }
      if (
        !Array.isArray(examples) ||
        !examples.length ||
        examples.some(({ en, zh }) => !hasText(en) || !hasText(zh))
      ) {
        throw new Error(`${entry}（${word}）需提供完整的中英文例句`);
      }
    }
    return { id, scene, audioLabel, words };
  });
}

export const vocabulary = loadGroups();
export const wordCount = vocabulary.reduce((sum, group) => sum + group.words.length, 0);
