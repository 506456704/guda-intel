import test from 'node:test';
import assert from 'node:assert/strict';
import { searchHints } from '../src/services/searchHints.js';

test('未输入或仅包含空白时返回空数组', () => {
  const titles = ['OpenAI 最新进展', 'AI Agent 指南'];
  assert.deepEqual(searchHints(undefined, titles), []);
  assert.deepEqual(searchHints(null, titles), []);
  assert.deepEqual(searchHints('', titles), []);
  assert.deepEqual(searchHints('   \t\n  ', titles), []);
});

test('忽略空格与大小写匹配并去除首尾空白', () => {
  const titles = [
    '  OpenAI   最新动态  ',
    'open ai 评测',
    '  ',
    '',
    '其他无关标题',
  ];

  assert.deepEqual(searchHints('  oPeN  Ai ', titles), [
    'OpenAI   最新动态',
    'open ai 评测',
  ]);
});

test('精确匹配优先于部分匹配', () => {
  const titles = [
    'AI Agent 架构解析',
    '深入理解 AI Agent',
    '  ai agent  ',
  ];

  assert.deepEqual(searchHints('AI  Agent', titles), [
    'ai agent',
    'AI Agent 架构解析',
    '深入理解 AI Agent',
  ]);
});

test('对重复标题去重（忽略首尾空白、内部空格与大小写）', () => {
  const titles = [
    '  Claude Code  ',
    'claude code',
    'CLAUDE   CODE',
    'Claude Code 教程',
    ' claude code 教程 ',
  ];

  assert.deepEqual(searchHints('claude', titles), [
    'Claude Code',
    'Claude Code 教程',
  ]);
});

test('最多返回 8 条结果且保留精确匹配优先', () => {
  const titles = [
    'AI 资讯 1',
    'AI 资讯 2',
    'AI 资讯 3',
    'AI 资讯 4',
    'AI 资讯 5',
    'AI 资讯 6',
    'AI 资讯 7',
    'AI 资讯 8',
    'AI 资讯 9',
    'AI',
  ];

  const result = searchHints('ai', titles);
  assert.equal(result.length, 8);
  assert.equal(result[0], 'AI');
  assert.deepEqual(result, [
    'AI',
    'AI 资讯 1',
    'AI 资讯 2',
    'AI 资讯 3',
    'AI 资讯 4',
    'AI 资讯 5',
    'AI 资讯 6',
    'AI 资讯 7',
  ]);
});

test('无匹配或未传标题列表时仅返回去除空白后的输入本身，不编造建议', () => {
  assert.deepEqual(searchHints('  量子计算  ', ['大模型周报', '前端工程化']), [
    '量子计算',
  ]);
  assert.deepEqual(searchHints('  咕哒情报  ', []), ['咕哒情报']);
  assert.deepEqual(searchHints('  咕哒情报  '), ['咕哒情报']);
});
