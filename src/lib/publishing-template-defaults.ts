/**
 * Fill only absent publishing metadata. Never replace a manually entered value,
 * including an intentional empty string. No social publishing is performed here.
 */
export type PublishingMetadata = {
  title?: string | null
  description?: string | null
  hashtags?: string | null
  tags?: string | null
  pinnedComment?: string | null
}

export type PublishingTemplateValues = {
  descriptionTemplate?: string | null
  hashtags?: string | null
  tags?: string | null
  pinnedComment?: string | null
}

export function applyPublishingTemplateDefaults<T extends PublishingMetadata>(
  record: T,
  template: PublishingTemplateValues,
): T {
  const defaults: PublishingMetadata = {
    description: template.descriptionTemplate,
    hashtags: template.hashtags,
    tags: template.tags,
    pinnedComment: template.pinnedComment,
  }
  const result = { ...record }
  for (const field of ['description', 'hashtags', 'tags', 'pinnedComment'] as const) {
    if (result[field] == null && defaults[field] != null) {
      Object.assign(result, { [field]: defaults[field] })
    }
  }
  return result
}
