import { describe, expect, it } from 'vitest'
import { applyPublishingTemplateDefaults } from './publishing-template-defaults'

const template = {
  descriptionTemplate: 'Default caption',
  hashtags: '#shorts',
  tags: 'mystery,horror',
  pinnedComment: 'What did you notice?',
}

describe('applyPublishingTemplateDefaults', () => {
  it('fills missing metadata while preserving the episode title', () => {
    expect(applyPublishingTemplateDefaults({ title: 'Episode title' }, template)).toEqual({
      title: 'Episode title',
      description: 'Default caption',
      hashtags: '#shorts',
      tags: 'mystery,horror',
      pinnedComment: 'What did you notice?',
    })
  })

  it('never replaces existing manual values', () => {
    const record = { description: 'My caption', hashtags: '#custom', tags: 'custom', pinnedComment: 'My comment' }
    expect(applyPublishingTemplateDefaults(record, template)).toEqual(record)
  })

  it('preserves intentionally empty manual fields', () => {
    expect(applyPublishingTemplateDefaults({ description: '', tags: '' }, template)).toMatchObject({
      description: '',
      tags: '',
      hashtags: '#shorts',
    })
  })

  it('does not mutate the source record', () => {
    const record = { description: null, title: 'Untouched' }
    applyPublishingTemplateDefaults(record, template)
    expect(record).toEqual({ description: null, title: 'Untouched' })
  })
})
