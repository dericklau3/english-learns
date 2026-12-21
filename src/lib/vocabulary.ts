import data from '../data/vocabulary.json';

export interface Word {
  anchor: string;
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
  const anchors = new Set<string>();
  const terms = new Set<string>();

  return data.map(({ id, scene, audioLabel, words }) => {
    if (!Number.isSafeInteger(id) || id < 1 || ids.has(id)) {
      throw new Error(`词汇组 id 必须是唯一的正整数，当前值为 ${id}`);
    }
    ids.add(id);
    if (!hasText(scene) || !Array.isArray(words) || !words.length) {
      throw new Error(`第 ${id} 组缺少场景名或词条`);
    }
    if (audioLabel !== 'listen' && audioLabel !== 'lookup') {
      throw new Error(`第 ${id} 组的 audioLabel 只能是 listen 或 lookup`);
    }

    for (const [index, { anchor, word, gloss, examples }] of words.entries()) {
      const entry = `第 ${id} 组第 ${index + 1} 个词`;
      if (!/^g[1-9]\d*-w[1-9]\d*$/.test(anchor) || anchors.has(anchor)) {
        throw new Error(`${entry} 的书签无效或重复：${anchor}`);
      }
      anchors.add(anchor);
      if (!hasText(word) || !hasText(gloss)) {
        throw new Error(`${entry} 缺少英文或中文释义`);
      }
      // May（五月）与 may（可以）保留为两个词条。
      const term = word.trim().replaceAll('’', "'");
      if (terms.has(term)) throw new Error(`${entry} 重复收录了 ${word}`);
      terms.add(term);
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
