import test from 'node:test';
import assert from 'node:assert/strict';
import { readHostLocale, resolveHostLocale, translate, outputLanguage } from '../lib/i18n.js';
import { renderOutcome } from '../lib/index.js';

const ctx = settings => ({ get: name => name === 'settings' ? settings : undefined });

test('从 settings.describe 读取 locale 配置条目', () => {
  const settings = {
    describe: () => [{ ns: 'theme', value: { preference: 'en' } }, { ns: 'locale', value: { preference: 'en' } }],
  };
  assert.equal(readHostLocale(ctx(settings)), 'en');
  assert.equal(readHostLocale(ctx({
    describe: () => [{ ns: 'locale', value: { preference: 'en-GB' } }],
  })), 'en');
  assert.equal(readHostLocale(ctx({
    describe: () => [{ ns: 'locale', value: { preference: 'ja-JP' } }],
  })), 'ja');
});

test('设置缺失或表单读取失败时默认中文', () => {
  assert.equal(readHostLocale(ctx(undefined)), 'zh');
  assert.equal(readHostLocale({ get() { throw new Error('unavailable'); } }), 'zh');
  assert.equal(readHostLocale(ctx({ describe() { throw new Error('no editor'); } })), 'zh');
  assert.equal(readHostLocale(ctx({ describe: () => [{ ns: 'locale', value: {} }] })), 'zh');
});

test('路由配置错误文案覆盖 8 种官方语言', () => {
  const expected = {
    zh: ['reviewProvider 不能为空。', 'reviewReasoningEffort 不能为空。', 'reviewProvider 或 reviewReasoningEffort 必须与 reviewModel 同时配置。'],
    en: ['reviewProvider must not be empty.', 'reviewReasoningEffort must not be empty.', 'reviewProvider or reviewReasoningEffort must be configured together with reviewModel.'],
    ja: ['reviewProvider を空にすることはできません。', 'reviewReasoningEffort を空にすることはできません。', 'reviewProvider または reviewReasoningEffort は reviewModel と同時に設定する必要があります。'],
    es: ['reviewProvider no puede estar vacío.', 'reviewReasoningEffort no puede estar vacío.', 'reviewProvider o reviewReasoningEffort debe configurarse junto con reviewModel.'],
    fr: ['reviewProvider ne peut pas être vide.', 'reviewReasoningEffort ne peut pas être vide.', 'reviewProvider ou reviewReasoningEffort doit être configuré avec reviewModel.'],
    de: ['reviewProvider darf nicht leer sein.', 'reviewReasoningEffort darf nicht leer sein.', 'reviewProvider oder reviewReasoningEffort muss zusammen mit reviewModel konfiguriert werden.'],
    ru: ['reviewProvider не может быть пустым.', 'reviewReasoningEffort не может быть пустым.', 'reviewProvider или reviewReasoningEffort необходимо настроить вместе с reviewModel.'],
    pt: ['reviewProvider não pode estar vazio.', 'reviewReasoningEffort não pode estar vazio.', 'reviewProvider ou reviewReasoningEffort deve ser configurado junto com reviewModel.'],
  };
  for (const [lang, values] of Object.entries(expected)) {
    assert.equal(translate(lang, 'reviewProvider 不能为空。'), values[0]);
    assert.equal(translate(lang, 'reviewReasoningEffort 不能为空。'), values[1]);
    assert.equal(translate(lang, 'reviewProvider 或 reviewReasoningEffort 必须与 reviewModel 同时配置。'), values[2]);
  }
});

test('审查路由与 effort 文案覆盖 8 种官方语言', () => {
  const expected = {
    zh: ['审查路由：', '有效 effort：', '未确认', '默认', '未记录'],
    en: ['Review route: ', 'Effective effort: ', 'Unconfirmed', 'Default', 'Not recorded'],
    ja: ['レビュールート：', '有効 effort：', '未確認', 'デフォルト', '未記録'],
    es: ['Ruta de revisión: ', 'Effort efectivo: ', 'Sin confirmar', 'Predeterminado', 'No registrado'],
    fr: ['Route de revue : ', 'Effort effectif : ', 'Non confirmé', 'Défaut', 'Non enregistré'],
    de: ['Review-Route: ', 'Effektiver Effort: ', 'Unbestätigt', 'Standard', 'Nicht erfasst'],
    ru: ['Маршрут анализа: ', 'Действующий effort: ', 'Не подтверждено', 'По умолчанию', 'Не записано'],
    pt: ['Rota de revisão: ', 'Effort efetivo: ', 'Não confirmado', 'Padrão', 'Não registrado'],
  };
  for (const [lang, values] of Object.entries(expected)) {
    assert.equal(translate(lang, '审查路由：'), values[0]);
    assert.equal(translate(lang, '有效 effort：'), values[1]);
    assert.equal(translate(lang, '未确认'), values[2]);
    assert.equal(translate(lang, '默认'), values[3]);
    assert.equal(translate(lang, '未记录'), values[4]);
  }
});

test('renderOutcome 保留技术标识且旧记录缺失路由时展示未记录', () => {
  const withRoute = { id: 'run', status: 'completed-clean', detail: '详情', route: { confirmed: true, provider: 'offline-review', model: 'route-test-model', reasoningEffort: 'high' } };
  const legacy = { id: 'legacy', status: 'completed-clean', detail: '旧记录详情' };
  for (const lang of ['zh', 'en', 'ja', 'es', 'fr', 'de', 'ru', 'pt']) {
    const routed = renderOutcome(withRoute, lang);
    assert.ok(routed.includes('offline-review'), routed);
    assert.ok(routed.includes('route-test-model'), routed);
    assert.ok(routed.includes('high'), routed);
    const legacyText = renderOutcome(legacy, lang);
    assert.ok(legacyText.includes(translate(lang, '审查路由：') + translate(lang, '未记录')), legacyText);
    assert.ok(legacyText.includes(translate(lang, '有效 effort：') + translate(lang, '未记录')), legacyText);
  }
});

test('全量覆盖 8 种官方语言的解析、词条翻译与提示词指令', () => {
  const languages = ['zh', 'en', 'ja', 'es', 'fr', 'de', 'ru', 'pt'];
  const expectedLabels = {
    zh: '代码审查',
    en: 'Code review',
    ja: 'コードレビュー',
    es: 'Revisión de código',
    fr: 'Revue de code',
    de: 'Code-Review',
    ru: 'Анализ кода',
    pt: 'Revisão de código',
  };
  const expectedNames = {
    zh: 'Simplified Chinese',
    en: 'English',
    ja: 'Japanese',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    ru: 'Russian',
    pt: 'Portuguese',
  };

  for (const lang of languages) {
    assert.equal(resolveHostLocale(lang), lang);
    assert.equal(resolveHostLocale(`${lang}-XX`), lang);
    assert.equal(translate(lang, '代码审查'), expectedLabels[lang]);
    assert.match(outputLanguage(lang), new RegExp(`Write user-facing review content in ${expectedNames[lang]} as GitHub Flavored Markdown`));
  }

  // 验证未知非支持语言回退 en 与宿主对齐，空/无效值默认 zh
  assert.equal(resolveHostLocale('it-IT'), 'en');
  assert.equal(resolveHostLocale('ko-KR'), 'en');
  assert.equal(resolveHostLocale(''), 'zh');
  assert.equal(resolveHostLocale('   '), 'zh');
  assert.equal(resolveHostLocale(null), 'zh');
  assert.equal(resolveHostLocale(undefined), 'zh');
});
