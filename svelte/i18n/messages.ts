// svelte/i18n/messages.ts

export type MessageKey =
  | 'settings.title'
  | 'settings.group.system'
  | 'settings.group.theme'
  | 'settings.group.settings'
  | 'settings.saveChanges'
  | 'settings.colors'
  | 'settings.colors.add'
  | 'settings.colors.name'
  | 'settings.colors.value'
  | 'settings.colors.remove'
  | 'settings.background'
  | 'settings.background.color'
  | 'settings.fonts'
  | 'settings.fonts.add'
  | 'settings.fonts.name'
  | 'settings.fonts.family'
  | 'settings.fonts.fallback'
  | 'settings.fonts.weights'
  | 'settings.fonts.remove'
  | 'settings.typography'
  | 'settings.buttons'
  | 'settings.buttons.color'
  | 'settings.buttons.backgroundColor'
  | 'settings.buttons.borderRadius'
  | 'settings.buttons.paddingY'
  | 'settings.buttons.paddingX'
  | 'settings.buttons.hint'
  | 'settings.buttons.reset'
  | 'settings.typography.heading'
  | 'settings.typography.body'
  | 'settings.typography.accent'
  | 'settings.typography.role'
  | 'settings.typography.role.h1'
  | 'settings.typography.role.h2'
  | 'settings.typography.role.h3'
  | 'settings.typography.role.h4'
  | 'settings.typography.role.h5'
  | 'settings.typography.role.h6'
  | 'settings.typography.role.body'
  | 'settings.typography.role.button'
  | 'settings.layout'
  | 'settings.layout.containerWidth'
  | 'settings.layout.sectionGap'
  | 'settings.layout.tabletBreakpoint'
  | 'settings.layout.mobileBreakpoint'
  | 'settings.layout.borderRadius'
  | 'editor.save'
  | 'editor.saving'
  | 'editor.saved'
  | 'editor.load'
  | 'editor.error.load'
  | 'editor.error.save'
  | 'editor.undo'
  | 'editor.redo'
  | 'editor.canvas.empty'
  | 'editor.canvas.emptyTitle'
  | 'editor.canvas.quickStart'
  | 'editor.canvas.blankContainer'
  | 'editor.canvas.blankContainerHint'
  | 'editor.canvas.twoColumns'
  | 'editor.canvas.twoColumnsHint'
  | 'editor.canvas.heroSection'
  | 'editor.canvas.heroSectionHint'
  | 'editor.canvas.templatesHint'
  | 'editor.canvas.importTemplate'
  | 'editor.canvas.quickInsertPrefix'
  | 'editor.canvas.quickInsertSuffix'
  | 'editor.canvas.label'
  | 'editor.canvas.selectBlock'
  | 'editor.canvas.emptyContainer'
  | 'editor.containerStructure'
  | 'editor.containerPreset'
  | 'editor.skipToCanvas'
  | 'editor.device.desktop'
  | 'editor.device.tablet'
  | 'editor.device.mobile'
  | 'editor.device.label'
  | 'editor.siteSettings'
  | 'editor.templates'
  | 'editor.seo'
  | 'editor.versions'
  | 'editor.saveDraft'
  | 'editor.publish'
  | 'editor.pages'
  | 'editor.moreActions'
  | 'pages.title'
  | 'pages.close'
  | 'pages.listLabel'
  | 'pages.empty'
  | 'pages.current'
  | 'pages.status.draft'
  | 'pages.status.published'
  | 'pages.blocks'
  | 'pages.open'
  | 'pages.openShort'
  | 'pages.edit'
  | 'pages.editShort'
  | 'pages.duplicate'
  | 'pages.duplicateShort'
  | 'pages.duplicateTitle'
  | 'pages.duplicateSlugSuffix'
  | 'pages.copySuffix'
  | 'pages.duplicateSave'
  | 'pages.duplicating'
  | 'pages.errorDuplicate'
  | 'pages.save'
  | 'pages.saving'
  | 'pages.cancel'
  | 'pages.errorUpdate'
  | 'pages.delete'
  | 'pages.deleteConfirm'
  | 'pages.deleteShort'
  | 'pages.deleteConfirmShort'
  | 'pages.createTitle'
  | 'pages.slugLabel'
  | 'pages.slugPlaceholder'
  | 'pages.titleLabel'
  | 'pages.titlePlaceholder'
  | 'pages.descriptionLabel'
  | 'pages.descriptionPlaceholder'
  | 'pages.create'
  | 'pages.creating'
  | 'pages.loading'
  | 'pages.errorSlug'
  | 'pages.errorCreate'
  | 'pages.errorOpen'
  | 'pages.errorDelete'
  | 'pages.backupTitle'
  | 'pages.backupHint'
  | 'pages.exportBackup'
  | 'pages.exporting'
  | 'pages.importBackup'
  | 'pages.importing'
  | 'pages.exported'
  | 'pages.imported'
  | 'pages.errorExport'
  | 'pages.errorImport'
  | 'pages.errorImportTooLarge'
  | 'pages.searchLabel'
  | 'pages.searchPlaceholder'
  | 'pages.clearSearch'
  | 'pages.noResults'
  | 'editor.blockActions'
  | 'editor.blockMenu'
  | 'editor.editBlock'
  | 'editor.dragBlock'
  | 'editor.preview'
  | 'editor.preview.frameTitle'
  | 'editor.exitPreview'
  | 'editor.insertWidget'
  | 'editor.insertWidgetHint'
  | 'editor.insertContainer'
  | 'editor.addChildContainer'
  | 'editor.dropWidgetHere'
  | 'editor.insertBeforeBlock'
  | 'editor.insertAfterBlock'
  | 'editor.panelLabel'
  | 'editor.panelBlock'
  | 'editor.panelSite'
  | 'editor.panelLayers'
  | 'editor.structure'
  | 'structure.title'
  | 'structure.close'
  | 'editor.inlineEdit'
  | 'navigator.title'
  | 'navigator.tree'
  | 'navigator.empty'
  | 'navigator.actions'
  | 'navigator.expand'
  | 'navigator.collapse'
  | 'editor.collapsePanel'
  | 'editor.expandPanel'
  | 'spacing.link'
  | 'spacing.unlink'
  | 'editor.moveUpBlock'
  | 'editor.moveDownBlock'
  | 'editor.duplicateBlock'
  | 'editor.deleteBlock'
  | 'templates.title'
  | 'templates.listLabel'
  | 'templates.close'
  | 'templates.apply'
  | 'templates.applyHint'
  | 'templates.previewLabel'
  | 'templates.blocks'
  | 'templates.error'
  | 'templates.builtin'
  | 'templates.custom'
  | 'templates.saveTitle'
  | 'templates.nameLabel'
  | 'templates.namePlaceholder'
  | 'templates.save'
  | 'templates.exportJson'
  | 'templates.importJson'
  | 'templates.delete'
  | 'templates.errorName'
  | 'templates.errorSave'
  | 'templates.errorExport'
  | 'templates.errorImport'
  | 'templates.errorImportTooLarge'
  | 'templates.traditional_gym.name'
  | 'templates.traditional_gym.description'
  | 'templates.crossfit_box.name'
  | 'templates.crossfit_box.description'
  | 'templates.yoga_pilates.name'
  | 'templates.yoga_pilates.description'
  | 'templates.martial_arts.name'
  | 'templates.martial_arts.description'
  | 'seo.title'
  | 'seo.close'
  | 'seo.pageTitle'
  | 'seo.description'
  | 'seo.canonical'
  | 'seo.language'
  | 'seo.social'
  | 'seo.ogTitle'
  | 'seo.ogDescription'
  | 'seo.ogImage'
  | 'seo.googlePreview'
  | 'seo.whatsappPreview'
  | 'seo.previewFallbackTitle'
  | 'seo.previewFallbackDescription'
  | 'versions.title'
  | 'versions.pageTitle'
  | 'versions.close'
  | 'versions.draft'
  | 'versions.draftHint'
  | 'versions.discardDraft'
  | 'versions.discardDraftConfirm'
  | 'versions.discardDraftError'
  | 'versions.autosavedAt'
  | 'versions.openDraft'
  | 'versions.published'
  | 'versions.statusPublished'
  | 'versions.currentBlocks'
  | 'versions.blocks'
  | 'versions.delete'
  | 'versions.loading'
  | 'versions.empty'
  | 'versions.restore'
  | 'versions.rename'
  | 'versions.renameVersion'
  | 'versions.labelInput'
  | 'versions.labelPlaceholder'
  | 'versions.saveLabel'
  | 'versions.cancelLabel'
  | 'versions.renameError'
  | 'versions.diffAgainst'
  | 'versions.note'
  | 'versions.compare'
  | 'versions.hideDiff'
  | 'versions.comparing'
  | 'versions.compareError'
  | 'versions.noChanges'
  | 'versions.diffAdded'
  | 'versions.diffRemoved'
  | 'versions.diffModified'
  | 'versions.diffMoved'
  | 'versions.diffKind.added'
  | 'versions.diffKind.removed'
  | 'versions.diffKind.modified'
  | 'versions.diffKind.moved'
  | 'versions.diffArea.type'
  | 'versions.diffArea.content'
  | 'versions.diffArea.styles'
  | 'versions.diffArea.responsive'
  | 'versions.diffArea.advanced'
  | 'versions.diffArea.order'
  | 'versions.diffContentFields'
  | 'versions.diffSeo'
  | 'versions.diffSettings'
  | 'properties.panelLabel'
  | 'properties.editBlock'
  | 'properties.selectBlock'
  | 'properties.tabs.content'
  | 'properties.tabs.style'
  | 'properties.tabs.advanced'
  | 'properties.noEditor'
  | 'properties.backgroundColor'
  | 'properties.textColor'
  | 'properties.padding'
  | 'properties.margin'
  | 'properties.typography'
  | 'properties.border'
  | 'properties.borderRadius'
  | 'properties.shadow'
  | 'properties.opacity'
  | 'properties.hoverHint'
  | 'properties.styleMode'
  | 'properties.styleNormal'
  | 'properties.styleHover'
  | 'properties.gradient'
  | 'properties.gradientFrom'
  | 'properties.gradientTo'
  | 'properties.gradientAngle'
  | 'properties.clearGradient'
  | 'properties.transition'
  | 'properties.transitionDuration'
  | 'properties.transitionEasing'
  | 'properties.transitionDelay'
  | 'properties.clearTransition'
  | 'properties.shadow.none'
  | 'properties.shadow.sm'
  | 'properties.shadow.md'
  | 'properties.shadow.lg'
  | 'properties.shadow.custom'
  | 'properties.anchorId'
  | 'properties.customClass'
  | 'properties.customCss'
  | 'properties.customCssPlaceholder'
  | 'properties.customCssHint'
  | 'properties.visibility'
  | 'properties.hideOnTablet'
  | 'properties.hideOnMobile'
  | 'properties.animation'
  | 'properties.animation.none'
  | 'properties.animation.fadeUp'
  | 'properties.animation.fadeIn'
  | 'properties.deleteBlock'
  | 'properties.containerLayout'
  | 'properties.containerSection'
  | 'properties.containerElements'
  | 'properties.containerAdvanced'
  | 'properties.containerLayoutType'
  | 'properties.containerUnit'
  | 'properties.containerResponsiveHint'
  | 'properties.containerDirection'
  | 'properties.containerContentWidth'
  | 'properties.containerWidth'
  | 'properties.containerMinHeight'
  | 'properties.containerJustify'
  | 'properties.containerAlignItems'
  | 'properties.containerGapRow'
  | 'properties.containerGapColumn'
  | 'properties.containerWrap'
  | 'properties.containerAlignContent'
  | 'properties.containerHint'
  | 'containerOption.flexbox'
  | 'containerOption.column'
  | 'containerOption.row'
  | 'containerOption.rowReverse'
  | 'containerOption.columnReverse'
  | 'containerOption.boxed'
  | 'containerOption.full'
  | 'containerOption.start'
  | 'containerOption.center'
  | 'containerOption.end'
  | 'containerOption.spaceBetween'
  | 'containerOption.spaceAround'
  | 'containerOption.spaceEvenly'
  | 'containerOption.stretch'
  | 'containerOption.nowrap'
  | 'containerOption.wrap'
  | 'blocks.heading.section'
  | 'blocks.heading.title'
  | 'blocks.heading.link'
  | 'blocks.heading.linkPlaceholder'
  | 'blocks.heading.htmlTag'
  | 'blocks.heading.align'
  | 'blocks.heading.alignLeft'
  | 'blocks.heading.alignCenter'
  | 'blocks.heading.alignRight'
  | 'blocks.heading.a11yNotice'
  | 'blocks.hero.title'
  | 'blocks.hero.titlePlaceholder'
  | 'blocks.hero.subtitle'
  | 'blocks.hero.subtitlePlaceholder'
  | 'blocks.hero.ctaText'
  | 'blocks.hero.ctaTextPlaceholder'
  | 'blocks.hero.ctaUrl'
  | 'blocks.hero.ctaUrlPlaceholder'
  | 'blocks.features.title'
  | 'blocks.features.titlePlaceholder'
  | 'blocks.features.subtitle'
  | 'blocks.features.subtitlePlaceholder'
  | 'blocks.features.items'
  | 'blocks.features.itemTitle'
  | 'blocks.features.itemDescription'
  | 'blocks.features.itemIcon'
  | 'blocks.navbar.primaryNav'
  | 'blocks.navbar.menu'
  | 'blocks.carousel.region'
  | 'blocks.carousel.previous'
  | 'blocks.carousel.next'
  | 'blocks.carousel.goToSlide'
  | 'blocks.gallery.lightboxLabel'
  | 'blocks.gallery.closeLightbox'
  | 'blockPalette.title'
  | 'blockPalette.tabWidgets'
  | 'blockPalette.add'
  | 'blockPalette.addBlock'
  | 'blockPalette.meta'
  | 'blockPalette.search'
  | 'blockPalette.searchPlaceholder'
  | 'blockPalette.clearSearch'
  | 'blockPalette.noResults'
  | 'blockPalette.group.layout'
  | 'blockPalette.group.basic'
  | 'blockPalette.group.content'
  | 'blockPalette.group.media'
  | 'blockPalette.group.form'
  | 'repeater.add'
  | 'repeater.addShort'
  | 'repeater.empty'
  | 'repeater.item'
  | 'repeater.moveUp'
  | 'repeater.moveDown'
  | 'repeater.remove'
  | 'schema.urlPlaceholder'
  | 'schema.richtextPlaceholder'
  | 'schema.imageUrl'
  | 'schema.imageAlt'
  | 'schema.imageWidth'
  | 'schema.imageHeight'
  | 'schema.chooseFromLibrary'
  | 'media.title'
  | 'media.close'
  | 'media.empty'
  | 'media.url'
  | 'media.alt'
  | 'media.width'
  | 'media.height'
  | 'media.add'
  | 'media.select'
  | 'media.upload'
  | 'media.noUpload'
  | 'media.error'
  | 'media.remove'
  | 'icon.none'
  | 'validation.summary'
  | 'validation.invalidField'
  | 'validation.invalidScheme'
  | 'validation.invalidImage'
  | 'validation.invalidHeading'
  | 'validation.invalidEmbed'
  | 'validation.invalidCoordinates'
  | 'validation.invalidClass'
  | 'validation.invalidCustomCss'
  | 'validation.invalidLength'
  | 'validation.invalidColor'
  | 'validation.unknownProperty'
  | 'validation.duplicateBlock'
  | 'validation.invalidRichtext'
  | 'validation.invalidPage';

export type Locale = 'en' | 'es';

export const messages: Record<Locale, Record<MessageKey, string>> = {
  en: {
    'settings.title': 'Site Settings',
    'settings.group.system': 'System design',
    'settings.group.theme': 'Theme style',
    'settings.group.settings': 'Settings',
    'settings.saveChanges': 'Save changes',
    'settings.colors': 'Global colors',
    'settings.colors.add': 'Add Color',
    'settings.colors.name': 'Color Name',
    'settings.colors.value': 'Color Value',
    'settings.colors.remove': 'Remove Color',
    'settings.background': 'Background',
    'settings.background.color': 'Page Background',
    'settings.fonts': 'Global fonts',
    'settings.fonts.add': 'Add Font',
    'settings.fonts.name': 'Font Name',
    'settings.fonts.family': 'Font Family',
    'settings.fonts.fallback': 'Fallback Font',
    'settings.fonts.weights': 'Weights',
    'settings.fonts.remove': 'Remove Font',
    'settings.typography': 'Typography',
    'settings.buttons': 'Buttons',
    'settings.buttons.color': 'Button text color',
    'settings.buttons.backgroundColor': 'Button background',
    'settings.buttons.borderRadius': 'Button border radius',
    'settings.buttons.paddingY': 'Vertical padding',
    'settings.buttons.paddingX': 'Horizontal padding',
    'settings.buttons.hint': 'Leave measurements empty to keep each block default.',
    'settings.buttons.reset': 'Reset button styles',
    'settings.typography.heading': 'Heading Preset',
    'settings.typography.body': 'Body Preset',
    'settings.typography.accent': 'Accent Preset',
    'settings.typography.role': 'Global role',
    'settings.typography.role.h1': 'H1',
    'settings.typography.role.h2': 'H2',
    'settings.typography.role.h3': 'H3',
    'settings.typography.role.h4': 'H4',
    'settings.typography.role.h5': 'H5',
    'settings.typography.role.h6': 'H6',
    'settings.typography.role.body': 'Body',
    'settings.typography.role.button': 'Button',
    'settings.layout': 'Layout & Spacing',
    'settings.layout.containerWidth': 'Container Max Width (px)',
    'settings.layout.sectionGap': 'Section Gap',
    'settings.layout.tabletBreakpoint': 'Tablet Breakpoint (px)',
    'settings.layout.mobileBreakpoint': 'Mobile Breakpoint (px)',
    'settings.layout.borderRadius': 'Border Radius',
    'editor.save': 'Save Page',
    'editor.saving': 'Saving...',
    'editor.saved': 'Page saved successfully',
    'editor.load': 'Load Page',
    'editor.error.load': 'Failed to load page data',
    'editor.error.save': 'Failed to save page data',
    'editor.undo': 'Undo',
    'editor.redo': 'Redo',
    'editor.canvas.empty': 'Add a container, choose a layout, or start from a ready-made template.',
    'editor.canvas.emptyTitle': 'Start designing',
    'editor.canvas.quickStart': 'Quick start',
    'editor.canvas.blankContainer': 'Blank container',
    'editor.canvas.blankContainerHint': 'Start from scratch',
    'editor.canvas.twoColumns': '2 columns',
    'editor.canvas.twoColumnsHint': '50 / 50 split',
    'editor.canvas.heroSection': 'Hero section',
    'editor.canvas.heroSectionHint': 'Headline + CTA',
    'editor.canvas.templatesHint': 'Ready-made pages',
    'editor.canvas.importTemplate': 'Import template',
    'editor.canvas.quickInsertPrefix': 'Press',
    'editor.canvas.quickInsertSuffix': 'to insert a widget quickly',
    'editor.canvas.label': 'Page canvas',
    'editor.canvas.selectBlock': 'Select {type} block',
    'editor.canvas.emptyContainer': 'Select this container and add blocks from the palette',
    'editor.containerStructure': 'Select structure',
    'editor.containerPreset': 'Apply layout {layout}',
    'editor.skipToCanvas': 'Skip to canvas',
    'editor.device.desktop': 'Desktop',
    'editor.device.tablet': 'Tablet',
    'editor.device.mobile': 'Mobile',
    'editor.device.label': 'Device preview',
    'editor.siteSettings': 'Site settings',
    'editor.templates': 'Templates',
    'editor.seo': 'SEO',
    'editor.versions': 'History',
    'editor.saveDraft': 'Save draft',
    'editor.publish': 'Publish',
    'editor.pages': 'Pages',
    'editor.moreActions': 'More actions',
    'pages.title': 'Pages',
    'pages.close': 'Close pages',
    'pages.listLabel': 'Page list',
    'pages.empty': 'No pages yet. Create the first page below.',
    'pages.current': 'Current page',
    'pages.status.draft': 'Draft',
    'pages.status.published': 'Published',
    'pages.blocks': '{count} blocks',
    'pages.open': 'Open page {title} (/{slug})',
    'pages.openShort': 'Open',
    'pages.edit': 'Edit page {title} (/{slug})',
    'pages.editShort': 'Edit',
    'pages.duplicate': 'Duplicate page {title} (/{slug})',
    'pages.duplicateShort': 'Duplicate',
    'pages.duplicateTitle': 'Duplicate page',
    'pages.duplicateSlugSuffix': 'copy',
    'pages.copySuffix': 'copy',
    'pages.duplicateSave': 'Create copy',
    'pages.duplicating': 'Duplicating...',
    'pages.errorDuplicate': 'Could not duplicate the page.',
    'pages.save': 'Save',
    'pages.saving': 'Saving...',
    'pages.cancel': 'Cancel',
    'pages.errorUpdate': 'Could not update the page.',
    'pages.delete': 'Delete page {title} (/{slug})',
    'pages.deleteConfirm': 'Confirm delete {title} (/{slug})',
    'pages.deleteShort': 'Delete',
    'pages.deleteConfirmShort': 'Confirm delete',
    'pages.createTitle': 'New page',
    'pages.slugLabel': 'Slug',
    'pages.slugPlaceholder': 'e.g. landing-gym',
    'pages.titleLabel': 'Title',
    'pages.titlePlaceholder': 'Page title',
    'pages.descriptionLabel': 'Description',
    'pages.descriptionPlaceholder': 'Short page description',
    'pages.create': 'Create page',
    'pages.creating': 'Creating...',
    'pages.loading': 'Loading pages...',
    'pages.errorSlug': 'Use lowercase letters, numbers and single hyphens for the slug.',
    'pages.errorCreate': 'Could not create the page.',
    'pages.errorOpen': 'Could not open the page.',
    'pages.errorDelete': 'Could not delete the page.',
    'pages.backupTitle': 'Backup',
    'pages.backupHint': 'Download or restore all pages as a JSON file.',
    'pages.exportBackup': 'Export backup',
    'pages.exporting': 'Exporting...',
    'pages.importBackup': 'Import backup',
    'pages.importing': 'Importing...',
    'pages.exported': 'Pages backup downloaded.',
    'pages.imported': 'Pages restored from the backup.',
    'pages.errorExport': 'Could not export the pages backup.',
    'pages.errorImport': 'Could not import the pages backup.',
    'pages.errorImportTooLarge': 'The backup file exceeds the {size} MB limit.',
    'pages.searchLabel': 'Search pages',
    'pages.searchPlaceholder': 'Search pages by title or slug...',
    'pages.clearSearch': 'Clear search',
    'pages.noResults': 'No pages match your search.',
    'editor.blockActions': 'Actions for {type}',
    'editor.blockMenu': 'More actions for {type}',
    'editor.editBlock': 'Edit {type} block',
    'editor.dragBlock': 'Drag {type} block',
    'editor.preview': 'Preview',
    'editor.preview.frameTitle': 'Page preview',
    'editor.exitPreview': 'Exit preview',
    'editor.insertWidget': 'Insert widget',
    'editor.insertWidgetHint': 'Choose a widget to insert at this position.',
    'editor.insertContainer': 'Add container',
    'editor.addChildContainer': 'Add new container',
    'editor.dropWidgetHere': 'Drag a widget here',
    'editor.insertBeforeBlock': 'Insert before {type} block',
    'editor.insertAfterBlock': 'Insert after {type} block',
    'editor.panelLabel': 'Editor panel',
    'editor.panelBlock': 'Block',
    'editor.panelSite': 'Site',
    'editor.panelLayers': 'Layers',
    'editor.structure': 'Structure',
    'structure.title': 'Structure',
    'structure.close': 'Close structure',
    'editor.inlineEdit': 'Edit {type} text',
    'navigator.title': 'Navigator',
    'navigator.tree': 'Block tree',
    'navigator.empty': 'No blocks yet. Add widgets from the Widgets tab.',
    'navigator.actions': 'Selected block actions',
    'navigator.expand': 'Expand {type}',
    'navigator.collapse': 'Collapse {type}',
    'editor.collapsePanel': 'Collapse panel',
    'editor.expandPanel': 'Expand panel',
    'spacing.link': 'Link sides',
    'spacing.unlink': 'Unlink sides',
    'editor.moveUpBlock': 'Move {type} block up',
    'editor.moveDownBlock': 'Move {type} block down',
    'editor.duplicateBlock': 'Duplicate {type} block',
    'editor.deleteBlock': 'Delete {type} block',
    'templates.title': 'Templates',
    'templates.listLabel': 'Available templates',
    'templates.close': 'Close templates',
    'templates.apply': 'Use this template',
    'templates.applyHint': 'Applying a template replaces the current page. You can undo it.',
    'templates.previewLabel': 'Preview',
    'templates.blocks': '{count} blocks',
    'templates.error': 'This template does not validate against the current schema.',
    'templates.builtin': 'Starter',
    'templates.custom': 'Custom',
    'templates.saveTitle': 'Save current page',
    'templates.nameLabel': 'Template name',
    'templates.namePlaceholder': 'e.g. Gym landing',
    'templates.save': 'Save template',
    'templates.exportJson': 'Export JSON',
    'templates.importJson': 'Import JSON',
    'templates.delete': 'Delete template {name}',
    'templates.errorName': 'Write a name for the template.',
    'templates.errorSave': 'The page is not valid and cannot be saved as a template.',
    'templates.errorExport': 'The page is not valid and cannot be exported.',
    'templates.errorImport': 'Could not import the JSON file.',
    'templates.errorImportTooLarge': 'The JSON file exceeds the {size} KB limit.',
    'templates.traditional_gym.name': 'Traditional gym',
    'templates.traditional_gym.description':
      'Full-service gym with classes, plans, coaches and contact details.',
    'templates.crossfit_box.name': 'CrossFit box',
    'templates.crossfit_box.description':
      'High-energy box landing with schedules, community proof and lead form.',
    'templates.yoga_pilates.name': 'Yoga & pilates',
    'templates.yoga_pilates.description':
      'Calm studio page focused on classes, pricing and wellbeing.',
    'templates.martial_arts.name': 'Martial arts',
    'templates.martial_arts.description':
      'Dojo page with programs, instructors, timetable and trial CTA.',
    'seo.title': 'SEO and social preview',
    'seo.close': 'Close SEO panel',
    'seo.pageTitle': 'Page title',
    'seo.description': 'Meta description',
    'seo.canonical': 'Canonical URL',
    'seo.language': 'Language code',
    'seo.social': 'Social sharing',
    'seo.ogTitle': 'Social title',
    'seo.ogDescription': 'Social description',
    'seo.ogImage': 'Social image URL',
    'seo.googlePreview': 'Google preview',
    'seo.whatsappPreview': 'WhatsApp preview',
    'seo.previewFallbackTitle': 'Page title',
    'seo.previewFallbackDescription':
      'Add a meta description to control how this page appears in search and social previews.',
    'versions.title': 'Drafts and versions',
    'versions.pageTitle': 'Page history',
    'versions.close': 'Close history',
    'versions.draft': 'Draft',
    'versions.draftHint': 'Autosaved changes that are not published yet.',
    'versions.discardDraft': 'Discard draft',
    'versions.discardDraftConfirm': 'Confirm discard',
    'versions.discardDraftError': 'Could not discard the draft.',
    'versions.autosavedAt': 'Last autosave: {date}',
    'versions.openDraft': 'Open draft',
    'versions.published': 'Published versions',
    'versions.statusPublished': 'Published',
    'versions.currentBlocks': 'Current page: {count} blocks',
    'versions.blocks': '{count} blocks',
    'versions.delete': 'Delete version {date}',
    'versions.loading': 'Loading versions…',
    'versions.empty': 'No published versions yet.',
    'versions.restore': 'Restore',
    'versions.rename': 'Rename',
    'versions.renameVersion': 'Rename version {date}',
    'versions.labelInput': 'Version label',
    'versions.labelPlaceholder': 'e.g. Home launch',
    'versions.saveLabel': 'Save',
    'versions.cancelLabel': 'Cancel',
    'versions.renameError': 'Could not rename this version.',
    'versions.diffAgainst': 'Diff against {version}',
    'versions.note':
      'Restoring loads the version into the editor. Publish it to make it the current page.',
    'versions.compare': 'Compare',
    'versions.hideDiff': 'Hide diff',
    'versions.comparing': 'Comparing version…',
    'versions.compareError': 'Could not compare this version.',
    'versions.noChanges': 'No changes compared to the current page.',
    'versions.diffAdded': 'Added: {count}',
    'versions.diffRemoved': 'Removed: {count}',
    'versions.diffModified': 'Modified: {count}',
    'versions.diffMoved': 'Moved: {count}',
    'versions.diffKind.added': 'Added',
    'versions.diffKind.removed': 'Removed',
    'versions.diffKind.modified': 'Modified',
    'versions.diffKind.moved': 'Moved',
    'versions.diffArea.type': 'Block type',
    'versions.diffArea.content': 'Content',
    'versions.diffArea.styles': 'Styles',
    'versions.diffArea.responsive': 'Responsive',
    'versions.diffArea.advanced': 'Advanced',
    'versions.diffArea.order': 'Order',
    'versions.diffContentFields': 'Content: {fields}',
    'versions.diffSeo': 'SEO changed',
    'versions.diffSettings': 'Site settings changed',
    'properties.panelLabel': 'Properties Panel',
    'properties.editBlock': 'Edit {type}',
    'properties.selectBlock': 'Select a block to edit its properties',
    'properties.tabs.content': 'Content',
    'properties.tabs.style': 'Style',
    'properties.tabs.advanced': 'Advanced',
    'properties.noEditor': 'No editor available for this block type.',
    'properties.backgroundColor': 'Background Color',
    'properties.textColor': 'Text Color',
    'properties.padding': 'Padding',
    'properties.margin': 'Margin',
    'properties.typography': 'Typography',
    'properties.border': 'Border',
    'properties.borderRadius': 'Border radius',
    'properties.shadow': 'Shadow',
    'properties.opacity': 'Opacity',
    'properties.gradient': 'Gradient',
    'properties.hoverHint':
      'Showing hover controls for the current device. Hover the block on the canvas to preview.',
    'properties.styleMode': 'Style state',
    'properties.styleNormal': 'Normal',
    'properties.styleHover': 'Hover',
    'properties.gradientFrom': 'From',
    'properties.gradientTo': 'To',
    'properties.gradientAngle': 'Angle (deg)',
    'properties.clearGradient': 'Remove gradient',
    'properties.transition': 'Transition',
    'properties.transitionDuration': 'Duration (ms)',
    'properties.transitionEasing': 'Easing',
    'properties.transitionDelay': 'Delay (ms)',
    'properties.clearTransition': 'Remove transition',
    'properties.shadow.none': 'None',
    'properties.shadow.sm': 'Small',
    'properties.shadow.md': 'Medium',
    'properties.shadow.lg': 'Large',
    'properties.shadow.custom': 'Custom',
    'properties.anchorId': 'Anchor ID',
    'properties.customClass': 'Custom CSS Classes',
    'properties.customCss': 'Custom CSS',
    'properties.customCssPlaceholder': 'letter-spacing: 0.05em;\ncolor: var(--sb-c-primary);',
    'properties.customCssHint':
      'Only safe visual declarations for this block (colors, spacing, typography, borders). No selectors, url() or !important.',
    'properties.visibility': 'Visibility',
    'properties.hideOnTablet': 'Hide on tablet',
    'properties.hideOnMobile': 'Hide on mobile',
    'properties.animation': 'Animation',
    'properties.animation.none': 'None',
    'properties.animation.fadeUp': 'Fade up',
    'properties.animation.fadeIn': 'Fade in',
    'properties.deleteBlock': 'Delete Block',
    'properties.containerLayout': 'Layout',
    'properties.containerSection': 'Container',
    'properties.containerElements': 'Elements',
    'properties.containerAdvanced': 'Additional options',
    'properties.containerLayoutType': 'Container layout',
    'properties.containerUnit': 'unit',
    'properties.containerResponsiveHint':
      'Editing {device} layout. Changes are saved only for this device.',
    'properties.containerDirection': 'Direction',
    'properties.containerContentWidth': 'Content width',
    'properties.containerWidth': 'Width',
    'properties.containerMinHeight': 'Min height',
    'properties.containerJustify': 'Justify content',
    'properties.containerAlignItems': 'Align items',
    'properties.containerGapRow': 'Row gap',
    'properties.containerGapColumn': 'Column gap',
    'properties.containerWrap': 'Wrap',
    'properties.containerAlignContent': 'Align content',
    'properties.containerHint': 'Choose the layout, then add widgets from the palette.',
    'containerOption.flexbox': 'Flexbox',
    'containerOption.column': 'Column',
    'containerOption.row': 'Row',
    'containerOption.rowReverse': 'Row (reverse)',
    'containerOption.columnReverse': 'Column (reverse)',
    'containerOption.boxed': 'Boxed',
    'containerOption.full': 'Full width',
    'containerOption.start': 'Start',
    'containerOption.center': 'Center',
    'containerOption.end': 'End',
    'containerOption.spaceBetween': 'Space between',
    'containerOption.spaceAround': 'Space around',
    'containerOption.spaceEvenly': 'Space evenly',
    'containerOption.stretch': 'Stretch',
    'containerOption.nowrap': 'No wrap',
    'containerOption.wrap': 'Wrap',
    'blocks.heading.section': 'Heading',
    'blocks.heading.title': 'Title',
    'blocks.heading.link': 'Link',
    'blocks.heading.linkPlaceholder': 'Type or paste a URL',
    'blocks.heading.htmlTag': 'HTML tag',
    'blocks.heading.align': 'Align',
    'blocks.heading.alignLeft': 'Left',
    'blocks.heading.alignCenter': 'Center',
    'blocks.heading.alignRight': 'Right',
    'blocks.heading.a11yNotice':
      'Accessible structure matters. Choose the heading level that matches the page outline.',
    'blocks.hero.title': 'Title',
    'blocks.hero.titlePlaceholder': 'Enter headline...',
    'blocks.hero.subtitle': 'Subtitle',
    'blocks.hero.subtitlePlaceholder': 'Enter supporting text...',
    'blocks.hero.ctaText': 'Button Text',
    'blocks.hero.ctaTextPlaceholder': 'e.g. Get Started',
    'blocks.hero.ctaUrl': 'Button URL',
    'blocks.hero.ctaUrlPlaceholder': 'https://... or #anchor',
    'blocks.features.title': 'Section Title',
    'blocks.features.titlePlaceholder': 'e.g. Why Train With Us',
    'blocks.features.subtitle': 'Subtitle',
    'blocks.features.subtitlePlaceholder': 'e.g. Top-tier coaching and modern facilities...',
    'blocks.features.items': 'Features List',
    'blocks.features.itemTitle': 'Title',
    'blocks.features.itemDescription': 'Description',
    'blocks.features.itemIcon': 'Icon',
    'blocks.navbar.primaryNav': 'Primary',
    'blocks.navbar.menu': 'Menu',
    'blocks.carousel.region': 'Carousel',
    'blocks.carousel.previous': 'Previous slide',
    'blocks.carousel.next': 'Next slide',
    'blocks.carousel.goToSlide': 'Go to slide {index}',
    'blocks.gallery.lightboxLabel': 'Image {index}: {alt}',
    'blocks.gallery.closeLightbox': 'Close lightbox',
    'blockPalette.title': 'Elements',
    'blockPalette.tabWidgets': 'Widgets',
    'blockPalette.add': 'Add',
    'blockPalette.addBlock': 'Add {name} block',
    'blockPalette.meta': '{category} · {count} fields',
    'blockPalette.search': 'Search widgets',
    'blockPalette.searchPlaceholder': 'Search widget...',
    'blockPalette.clearSearch': 'Clear search',
    'blockPalette.noResults': 'No widgets match your search.',
    'blockPalette.group.layout': 'Layout',
    'blockPalette.group.basic': 'Basic',
    'blockPalette.group.content': 'Content',
    'blockPalette.group.media': 'Media',
    'blockPalette.group.form': 'Forms',
    'repeater.add': 'Add item',
    'repeater.addShort': '+ Add',
    'repeater.empty': 'No items',
    'repeater.item': 'Item {index}',
    'repeater.moveUp': 'Move item {index} up',
    'repeater.moveDown': 'Move item {index} down',
    'repeater.remove': 'Remove item {index}',
    'schema.urlPlaceholder': 'https://...',
    'schema.richtextPlaceholder': 'Plain text; rich formatting is preserved only when untouched',
    'schema.imageUrl': 'URL',
    'schema.imageAlt': 'Alt',
    'schema.imageWidth': 'Width',
    'schema.imageHeight': 'Height',
    'schema.chooseFromLibrary': 'Choose from library',
    'media.title': 'Media library',
    'media.close': 'Close',
    'media.empty': 'No media yet.',
    'media.url': 'Image URL',
    'media.alt': 'Alt text',
    'media.width': 'Width',
    'media.height': 'Height',
    'media.add': 'Add image',
    'media.select': 'Use image',
    'media.upload': 'Upload image',
    'media.noUpload': 'Configure a MediaAdapter with upload support to upload files.',
    'media.error': 'Could not add the image.',
    'media.remove': 'Remove image',
    'icon.none': '(None)',
    'validation.summary': '{count} field(s) need attention before saving',
    'validation.invalidField': 'Check this field.',
    'validation.invalidScheme': 'Use a valid https:// URL.',
    'validation.invalidImage': 'Use an https:// image with alt text, width and height.',
    'validation.invalidHeading':
      'Fix the heading level; the page needs one h1 and no skipped levels.',
    'validation.invalidEmbed':
      'Use a valid video ID (letters, numbers, hyphens or underscores; 6–64 characters).',
    'validation.invalidCoordinates':
      'Use a latitude between -90 and 90, longitude between -180 and 180 and zoom between 1 and 19.',
    'validation.invalidClass': 'Use valid CSS class names.',
    'validation.invalidCustomCss':
      'Use only allowed CSS declarations (e.g. color: #fff; padding-top: 1rem;) without selectors, url() or !important.',
    'validation.invalidLength': 'The value is outside the allowed range.',
    'validation.invalidColor': 'Use a valid CSS color.',
    'validation.unknownProperty': 'This value is not allowed.',
    'validation.duplicateBlock': 'Two blocks share the same id.',
    'validation.invalidRichtext': 'The rich text content is not valid.',
    'validation.invalidPage': 'The page could not be validated.',
  },
  es: {
    'settings.title': 'Ajustes del sitio',
    'settings.group.system': 'Diseño del sistema',
    'settings.group.theme': 'Estilo del tema',
    'settings.group.settings': 'Ajustes',
    'settings.saveChanges': 'Guardar cambios',
    'settings.colors': 'Colores globales',
    'settings.colors.add': 'Añadir Color',
    'settings.colors.name': 'Nombre del Color',
    'settings.colors.value': 'Valor del Color',
    'settings.colors.remove': 'Eliminar Color',
    'settings.background': 'Fondo',
    'settings.background.color': 'Fondo de Página',
    'settings.fonts': 'Fuentes globales',
    'settings.fonts.add': 'Añadir Tipografía',
    'settings.fonts.name': 'Nombre de Tipografía',
    'settings.fonts.family': 'Familia Tipográfica',
    'settings.fonts.fallback': 'Tipografía de Respaldo',
    'settings.fonts.weights': 'Pesos',
    'settings.fonts.remove': 'Eliminar Tipografía',
    'settings.typography': 'Tipografía',
    'settings.buttons': 'Botones',
    'settings.buttons.color': 'Color de texto de botones',
    'settings.buttons.backgroundColor': 'Fondo de botones',
    'settings.buttons.borderRadius': 'Radio de borde de botones',
    'settings.buttons.paddingY': 'Padding vertical',
    'settings.buttons.paddingX': 'Padding horizontal',
    'settings.buttons.hint':
      'Deja las medidas vacías para mantener el valor por defecto de cada bloque.',
    'settings.buttons.reset': 'Restablecer botones',
    'settings.typography.heading': 'Encabezados',
    'settings.typography.body': 'Cuerpo de Texto',
    'settings.typography.accent': 'Texto de Acento',
    'settings.typography.role': 'Rol global',
    'settings.typography.role.h1': 'H1',
    'settings.typography.role.h2': 'H2',
    'settings.typography.role.h3': 'H3',
    'settings.typography.role.h4': 'H4',
    'settings.typography.role.h5': 'H5',
    'settings.typography.role.h6': 'H6',
    'settings.typography.role.body': 'Cuerpo',
    'settings.typography.role.button': 'Botón',
    'settings.layout': 'Diseño y Espaciado',
    'settings.layout.containerWidth': 'Ancho Máximo de Contenedor (px)',
    'settings.layout.sectionGap': 'Separación entre Secciones',
    'settings.layout.tabletBreakpoint': 'Punto de Corte Tablet (px)',
    'settings.layout.mobileBreakpoint': 'Punto de Corte Móvil (px)',
    'settings.layout.borderRadius': 'Radio de Borde',
    'editor.save': 'Guardar Página',
    'editor.saving': 'Guardando...',
    'editor.saved': 'Página guardada con éxito',
    'editor.load': 'Cargar Página',
    'editor.error.load': 'Error al cargar los datos de la página',
    'editor.error.save': 'Error al guardar los datos de la página',
    'editor.undo': 'Deshacer',
    'editor.redo': 'Rehacer',
    'editor.canvas.empty':
      'Añade un contenedor, elige una disposición o empieza con una plantilla lista.',
    'editor.canvas.emptyTitle': 'Empieza a diseñar',
    'editor.canvas.quickStart': 'Inicio rápido',
    'editor.canvas.blankContainer': 'Contenedor vacío',
    'editor.canvas.blankContainerHint': 'Empieza desde cero',
    'editor.canvas.twoColumns': '2 columnas',
    'editor.canvas.twoColumnsHint': 'División 50 / 50',
    'editor.canvas.heroSection': 'Sección hero',
    'editor.canvas.heroSectionHint': 'Titular + CTA',
    'editor.canvas.templatesHint': 'Páginas listas',
    'editor.canvas.importTemplate': 'Importar plantilla',
    'editor.canvas.quickInsertPrefix': 'Presiona',
    'editor.canvas.quickInsertSuffix': 'para insertar un widget rápido',
    'editor.canvas.label': 'Lienzo de página',
    'editor.canvas.selectBlock': 'Seleccionar bloque {type}',
    'editor.canvas.emptyContainer': 'Selecciona este contenedor y añade bloques desde la paleta',
    'editor.containerStructure': 'Selecciona la estructura',
    'editor.containerPreset': 'Aplicar diseño {layout}',
    'editor.skipToCanvas': 'Ir al lienzo',
    'editor.device.desktop': 'Escritorio',
    'editor.device.tablet': 'Tablet',
    'editor.device.mobile': 'Móvil',
    'editor.device.label': 'Vista por dispositivo',
    'editor.siteSettings': 'Ajustes del sitio',
    'editor.templates': 'Plantillas',
    'editor.seo': 'SEO',
    'editor.versions': 'Historial',
    'editor.saveDraft': 'Guardar borrador',
    'editor.publish': 'Publicar',
    'editor.pages': 'Páginas',
    'editor.moreActions': 'Más acciones',
    'pages.title': 'Páginas',
    'pages.close': 'Cerrar páginas',
    'pages.listLabel': 'Lista de páginas',
    'pages.empty': 'Aún no hay páginas. Crea la primera página abajo.',
    'pages.current': 'Página actual',
    'pages.status.draft': 'Borrador',
    'pages.status.published': 'Publicada',
    'pages.blocks': '{count} bloques',
    'pages.open': 'Abrir página {title} (/{slug})',
    'pages.openShort': 'Abrir',
    'pages.edit': 'Editar página {title} (/{slug})',
    'pages.editShort': 'Editar',
    'pages.duplicate': 'Duplicar página {title} (/{slug})',
    'pages.duplicateShort': 'Duplicar',
    'pages.duplicateTitle': 'Duplicar página',
    'pages.duplicateSlugSuffix': 'copia',
    'pages.copySuffix': 'copia',
    'pages.duplicateSave': 'Crear copia',
    'pages.duplicating': 'Duplicando...',
    'pages.errorDuplicate': 'No se pudo duplicar la página.',
    'pages.save': 'Guardar',
    'pages.saving': 'Guardando...',
    'pages.cancel': 'Cancelar',
    'pages.errorUpdate': 'No se pudo actualizar la página.',
    'pages.delete': 'Eliminar página {title} (/{slug})',
    'pages.deleteConfirm': 'Confirmar borrado de {title} (/{slug})',
    'pages.deleteShort': 'Eliminar',
    'pages.deleteConfirmShort': 'Confirmar borrado',
    'pages.createTitle': 'Nueva página',
    'pages.slugLabel': 'Slug',
    'pages.slugPlaceholder': 'ej. landing-gimnasio',
    'pages.titleLabel': 'Título',
    'pages.titlePlaceholder': 'Título de la página',
    'pages.descriptionLabel': 'Descripción',
    'pages.descriptionPlaceholder': 'Descripción breve de la página',
    'pages.create': 'Crear página',
    'pages.creating': 'Creando...',
    'pages.loading': 'Cargando páginas...',
    'pages.errorSlug': 'Usa minúsculas, números y guiones simples para el slug.',
    'pages.errorCreate': 'No se pudo crear la página.',
    'pages.errorOpen': 'No se pudo abrir la página.',
    'pages.errorDelete': 'No se pudo eliminar la página.',
    'pages.backupTitle': 'Copia de seguridad',
    'pages.backupHint': 'Descarga o restaura todas las páginas en un archivo JSON.',
    'pages.exportBackup': 'Exportar copia',
    'pages.exporting': 'Exportando...',
    'pages.importBackup': 'Importar copia',
    'pages.importing': 'Importando...',
    'pages.exported': 'Copia de páginas descargada.',
    'pages.imported': 'Páginas restauradas desde la copia.',
    'pages.errorExport': 'No se pudo exportar la copia de las páginas.',
    'pages.errorImport': 'No se pudo importar la copia de las páginas.',
    'pages.errorImportTooLarge': 'El archivo de copia supera el límite de {size} MB.',
    'pages.searchLabel': 'Buscar páginas',
    'pages.searchPlaceholder': 'Buscar páginas por título o slug...',
    'pages.clearSearch': 'Limpiar búsqueda',
    'pages.noResults': 'Ninguna página coincide con la búsqueda.',
    'editor.blockActions': 'Acciones para {type}',
    'editor.blockMenu': 'Más acciones para {type}',
    'editor.editBlock': 'Editar bloque {type}',
    'editor.dragBlock': 'Arrastrar bloque {type}',
    'editor.preview': 'Vista previa',
    'editor.preview.frameTitle': 'Vista previa de la página',
    'editor.exitPreview': 'Salir de vista previa',
    'editor.insertWidget': 'Insertar widget',
    'editor.insertWidgetHint': 'Elige un widget para insertarlo en esta posición.',
    'editor.insertContainer': 'Añadir contenedor',
    'editor.addChildContainer': 'Añadir nuevo contenedor',
    'editor.dropWidgetHere': 'Arrastra aquí el widget',
    'editor.insertBeforeBlock': 'Insertar antes del bloque {type}',
    'editor.insertAfterBlock': 'Insertar después del bloque {type}',
    'editor.panelLabel': 'Panel del editor',
    'editor.panelBlock': 'Bloque',
    'editor.panelSite': 'Sitio',
    'editor.panelLayers': 'Capas',
    'editor.structure': 'Estructura',
    'structure.title': 'Estructura',
    'structure.close': 'Cerrar estructura',
    'editor.inlineEdit': 'Editar texto de {type}',
    'navigator.title': 'Navegador',
    'navigator.tree': 'Árbol de bloques',
    'navigator.empty': 'Todavía no hay bloques. Añade widgets desde la pestaña Widgets.',
    'navigator.actions': 'Acciones del bloque seleccionado',
    'navigator.expand': 'Expandir {type}',
    'navigator.collapse': 'Colapsar {type}',
    'editor.collapsePanel': 'Colapsar panel',
    'editor.expandPanel': 'Expandir panel',
    'spacing.link': 'Enlazar lados',
    'spacing.unlink': 'Desenlazar lados',
    'editor.moveUpBlock': 'Subir bloque {type}',
    'editor.moveDownBlock': 'Bajar bloque {type}',
    'editor.duplicateBlock': 'Duplicar bloque {type}',
    'editor.deleteBlock': 'Eliminar bloque {type}',
    'templates.title': 'Plantillas',
    'templates.listLabel': 'Plantillas disponibles',
    'templates.close': 'Cerrar plantillas',
    'templates.apply': 'Usar esta plantilla',
    'templates.applyHint': 'Aplicar una plantilla reemplaza la página actual. Puedes deshacerlo.',
    'templates.previewLabel': 'Vista previa',
    'templates.blocks': '{count} bloques',
    'templates.error': 'Esta plantilla no valida con el esquema actual.',
    'templates.builtin': 'Inicial',
    'templates.custom': 'Personalizada',
    'templates.saveTitle': 'Guardar página actual',
    'templates.nameLabel': 'Nombre de la plantilla',
    'templates.namePlaceholder': 'Ej. Landing gimnasio',
    'templates.save': 'Guardar plantilla',
    'templates.exportJson': 'Exportar JSON',
    'templates.importJson': 'Importar JSON',
    'templates.delete': 'Eliminar plantilla {name}',
    'templates.errorName': 'Escribe un nombre para la plantilla.',
    'templates.errorSave': 'La página no es válida y no se puede guardar como plantilla.',
    'templates.errorExport': 'La página no es válida y no se puede exportar.',
    'templates.errorImport': 'No se pudo importar el archivo JSON.',
    'templates.errorImportTooLarge': 'El archivo JSON supera el límite de {size} KB.',
    'templates.traditional_gym.name': 'Gimnasio tradicional',
    'templates.traditional_gym.description':
      'Gimnasio completo con clases, planes, entrenadores y contacto.',
    'templates.crossfit_box.name': 'Box de CrossFit',
    'templates.crossfit_box.description':
      'Landing de box con horarios, prueba social y formulario de contacto.',
    'templates.yoga_pilates.name': 'Yoga y pilates',
    'templates.yoga_pilates.description':
      'Página de estudio centrada en clases, precios y bienestar.',
    'templates.martial_arts.name': 'Artes marciales',
    'templates.martial_arts.description':
      'Página de dojo con programas, instructores, horario y clase de prueba.',
    'seo.title': 'SEO y vista previa social',
    'seo.close': 'Cerrar panel SEO',
    'seo.pageTitle': 'Título de página',
    'seo.description': 'Meta descripción',
    'seo.canonical': 'URL canónica',
    'seo.language': 'Código de idioma',
    'seo.social': 'Compartir en redes',
    'seo.ogTitle': 'Título social',
    'seo.ogDescription': 'Descripción social',
    'seo.ogImage': 'URL de imagen social',
    'seo.googlePreview': 'Vista previa en Google',
    'seo.whatsappPreview': 'Vista previa en WhatsApp',
    'seo.previewFallbackTitle': 'Título de página',
    'seo.previewFallbackDescription':
      'Añade una meta descripción para controlar cómo aparece esta página en buscadores y redes.',
    'versions.title': 'Borradores y versiones',
    'versions.pageTitle': 'Historial de la página',
    'versions.close': 'Cerrar historial',
    'versions.draft': 'Borrador',
    'versions.draftHint': 'Cambios autoguardados que aún no se han publicado.',
    'versions.discardDraft': 'Descartar borrador',
    'versions.discardDraftConfirm': 'Confirmar descarte',
    'versions.discardDraftError': 'No se pudo descartar el borrador.',
    'versions.autosavedAt': 'Último autoguardado: {date}',
    'versions.openDraft': 'Abrir borrador',
    'versions.published': 'Versiones publicadas',
    'versions.statusPublished': 'Publicada',
    'versions.currentBlocks': 'Página actual: {count} bloques',
    'versions.blocks': '{count} bloques',
    'versions.delete': 'Eliminar versión {date}',
    'versions.loading': 'Cargando versiones…',
    'versions.empty': 'Todavía no hay versiones publicadas.',
    'versions.restore': 'Restaurar',
    'versions.rename': 'Renombrar',
    'versions.renameVersion': 'Renombrar versión {date}',
    'versions.labelInput': 'Etiqueta de versión',
    'versions.labelPlaceholder': 'Ej. Lanzamiento inicio',
    'versions.saveLabel': 'Guardar',
    'versions.cancelLabel': 'Cancelar',
    'versions.renameError': 'No se pudo renombrar esta versión.',
    'versions.diffAgainst': 'Diff respecto a {version}',
    'versions.note':
      'Restaurar carga la versión en el editor. Publícala para convertirla en la página actual.',
    'versions.compare': 'Comparar',
    'versions.hideDiff': 'Ocultar diff',
    'versions.comparing': 'Comparando versión…',
    'versions.compareError': 'No se pudo comparar esta versión.',
    'versions.noChanges': 'Sin cambios respecto a la página actual.',
    'versions.diffAdded': 'Añadidos: {count}',
    'versions.diffRemoved': 'Eliminados: {count}',
    'versions.diffModified': 'Modificados: {count}',
    'versions.diffMoved': 'Movidos: {count}',
    'versions.diffKind.added': 'Añadido',
    'versions.diffKind.removed': 'Eliminado',
    'versions.diffKind.modified': 'Modificado',
    'versions.diffKind.moved': 'Movido',
    'versions.diffArea.type': 'Tipo de bloque',
    'versions.diffArea.content': 'Contenido',
    'versions.diffArea.styles': 'Estilos',
    'versions.diffArea.responsive': 'Responsive',
    'versions.diffArea.advanced': 'Avanzado',
    'versions.diffArea.order': 'Orden',
    'versions.diffContentFields': 'Contenido: {fields}',
    'versions.diffSeo': 'SEO modificado',
    'versions.diffSettings': 'Ajustes del sitio modificados',
    'properties.panelLabel': 'Panel de Propiedades',
    'properties.editBlock': 'Editar {type}',
    'properties.selectBlock': 'Selecciona un bloque para editar sus propiedades',
    'properties.tabs.content': 'Contenido',
    'properties.tabs.style': 'Estilo',
    'properties.tabs.advanced': 'Avanzado',
    'properties.noEditor': 'No hay editor disponible para este tipo de bloque.',
    'properties.backgroundColor': 'Color de Fondo',
    'properties.textColor': 'Color de Texto',
    'properties.padding': 'Relleno',
    'properties.margin': 'Margen',
    'properties.typography': 'Tipografía',
    'properties.border': 'Borde',
    'properties.borderRadius': 'Radio de borde',
    'properties.shadow': 'Sombra',
    'properties.opacity': 'Opacidad',
    'properties.gradient': 'Gradiente',
    'properties.hoverHint':
      'Mostrando controles de hover para el dispositivo actual. Pasa el cursor sobre el bloque en el lienzo para previsualizar.',
    'properties.styleMode': 'Estado de estilo',
    'properties.styleNormal': 'Normal',
    'properties.styleHover': 'Hover',
    'properties.gradientFrom': 'Desde',
    'properties.gradientTo': 'Hasta',
    'properties.gradientAngle': 'Ángulo (grados)',
    'properties.clearGradient': 'Quitar gradiente',
    'properties.transition': 'Transición',
    'properties.transitionDuration': 'Duración (ms)',
    'properties.transitionEasing': 'Curva de animación',
    'properties.transitionDelay': 'Retardo (ms)',
    'properties.clearTransition': 'Quitar transición',
    'properties.shadow.none': 'Ninguna',
    'properties.shadow.sm': 'Pequeña',
    'properties.shadow.md': 'Mediana',
    'properties.shadow.lg': 'Grande',
    'properties.shadow.custom': 'Personalizada',
    'properties.anchorId': 'ID de Ancla',
    'properties.customClass': 'Clases CSS Personalizadas',
    'properties.customCss': 'CSS personalizado',
    'properties.customCssPlaceholder': 'letter-spacing: 0.05em;\ncolor: var(--sb-c-primary);',
    'properties.customCssHint':
      'Solo declaraciones visuales seguras para este bloque (colores, espaciado, tipografía, bordes). Sin selectores, url() ni !important.',
    'properties.visibility': 'Visibilidad',
    'properties.hideOnTablet': 'Ocultar en tablet',
    'properties.hideOnMobile': 'Ocultar en móvil',
    'properties.animation': 'Animación',
    'properties.animation.none': 'Ninguna',
    'properties.animation.fadeUp': 'Aparecer subiendo',
    'properties.animation.fadeIn': 'Aparecer',
    'properties.deleteBlock': 'Eliminar Bloque',
    'properties.containerLayout': 'Disposición',
    'properties.containerSection': 'Contenedor',
    'properties.containerElements': 'Elementos',
    'properties.containerAdvanced': 'Opciones adicionales',
    'properties.containerLayoutType': 'Disposición del contenedor',
    'properties.containerUnit': 'unidad',
    'properties.containerResponsiveHint':
      'Editando el diseño {device}. Los cambios se guardan solo para este dispositivo.',
    'properties.containerDirection': 'Dirección',
    'properties.containerContentWidth': 'Ancho del contenido',
    'properties.containerWidth': 'Ancho',
    'properties.containerMinHeight': 'Altura mínima',
    'properties.containerJustify': 'Contenido justificado',
    'properties.containerAlignItems': 'Alinear elementos',
    'properties.containerGapRow': 'Hueco de fila',
    'properties.containerGapColumn': 'Hueco de columna',
    'properties.containerWrap': 'Envoltura',
    'properties.containerAlignContent': 'Alinear contenido',
    'properties.containerHint': 'Elige la disposición y añade widgets desde la paleta.',
    'containerOption.flexbox': 'Flexbox',
    'containerOption.column': 'Columna',
    'containerOption.row': 'Fila',
    'containerOption.rowReverse': 'Fila (invertida)',
    'containerOption.columnReverse': 'Columna (invertida)',
    'containerOption.boxed': 'Caja',
    'containerOption.full': 'Ancho completo',
    'containerOption.start': 'Inicio',
    'containerOption.center': 'Centro',
    'containerOption.end': 'Fin',
    'containerOption.spaceBetween': 'Espacio intermedio',
    'containerOption.spaceAround': 'Espaciado alrededor',
    'containerOption.spaceEvenly': 'Espaciado uniforme',
    'containerOption.stretch': 'Estirar',
    'containerOption.nowrap': 'Sin envoltura',
    'containerOption.wrap': 'Envoltura',
    'blocks.heading.section': 'Encabezado',
    'blocks.heading.title': 'Título',
    'blocks.heading.link': 'Enlace',
    'blocks.heading.linkPlaceholder': 'Escribe o pega una URL',
    'blocks.heading.htmlTag': 'Etiqueta HTML',
    'blocks.heading.align': 'Alineación',
    'blocks.heading.alignLeft': 'Izquierda',
    'blocks.heading.alignCenter': 'Centro',
    'blocks.heading.alignRight': 'Derecha',
    'blocks.heading.a11yNotice':
      'La estructura accesible es importante. Elige el nivel de encabezado que corresponda con el esquema de la página.',
    'blocks.hero.title': 'Título',
    'blocks.hero.titlePlaceholder': 'Escribe el titular...',
    'blocks.hero.subtitle': 'Subtítulo',
    'blocks.hero.subtitlePlaceholder': 'Escribe el texto de apoyo...',
    'blocks.hero.ctaText': 'Texto del Botón',
    'blocks.hero.ctaTextPlaceholder': 'Ej. Comenzar',
    'blocks.hero.ctaUrl': 'URL del Botón',
    'blocks.hero.ctaUrlPlaceholder': 'https://... o #ancla',
    'blocks.features.title': 'Título de Sección',
    'blocks.features.titlePlaceholder': 'Ej. Por qué entrenar con nosotros',
    'blocks.features.subtitle': 'Subtítulo',
    'blocks.features.subtitlePlaceholder':
      'Ej. Entrenadores de primer nivel e instalaciones modernas...',
    'blocks.features.items': 'Lista de Características',
    'blocks.features.itemTitle': 'Título',
    'blocks.features.itemDescription': 'Descripción',
    'blocks.features.itemIcon': 'Icono',
    'blocks.navbar.primaryNav': 'Principal',
    'blocks.navbar.menu': 'Menú',
    'blocks.carousel.region': 'Carrusel',
    'blocks.carousel.previous': 'Diapositiva anterior',
    'blocks.carousel.next': 'Diapositiva siguiente',
    'blocks.carousel.goToSlide': 'Ir a la diapositiva {index}',
    'blocks.gallery.lightboxLabel': 'Imagen {index}: {alt}',
    'blocks.gallery.closeLightbox': 'Cerrar lightbox',
    'blockPalette.title': 'Elementos',
    'blockPalette.tabWidgets': 'Widgets',
    'blockPalette.add': 'Añadir',
    'blockPalette.addBlock': 'Añadir bloque {name}',
    'blockPalette.meta': '{category} · {count} campos',
    'blockPalette.search': 'Buscar widgets',
    'blockPalette.searchPlaceholder': 'Buscar widget...',
    'blockPalette.clearSearch': 'Limpiar búsqueda',
    'blockPalette.noResults': 'Ningún widget coincide con la búsqueda.',
    'blockPalette.group.layout': 'Diseño',
    'blockPalette.group.basic': 'Básicos',
    'blockPalette.group.content': 'Contenido',
    'blockPalette.group.media': 'Medios',
    'blockPalette.group.form': 'Formularios',
    'repeater.add': 'Añadir elemento',
    'repeater.addShort': '+ Añadir',
    'repeater.empty': 'Sin elementos',
    'repeater.item': 'Elemento {index}',
    'repeater.moveUp': 'Mover elemento {index} arriba',
    'repeater.moveDown': 'Mover elemento {index} abajo',
    'repeater.remove': 'Eliminar elemento {index}',
    'schema.urlPlaceholder': 'https://...',
    'schema.richtextPlaceholder':
      'Texto plano; el formato enriquecido solo se conserva si no se edita',
    'schema.imageUrl': 'URL',
    'schema.imageAlt': 'Texto alternativo',
    'schema.imageWidth': 'Ancho',
    'schema.imageHeight': 'Alto',
    'schema.chooseFromLibrary': 'Elegir de la biblioteca',
    'media.title': 'Biblioteca de medios',
    'media.close': 'Cerrar',
    'media.empty': 'Todavía no hay imágenes.',
    'media.url': 'URL de imagen',
    'media.alt': 'Texto alternativo',
    'media.width': 'Ancho',
    'media.height': 'Alto',
    'media.add': 'Añadir imagen',
    'media.select': 'Usar imagen',
    'media.upload': 'Subir imagen',
    'media.noUpload': 'Configura un MediaAdapter con subida para subir archivos.',
    'media.error': 'No se pudo añadir la imagen.',
    'media.remove': 'Eliminar imagen',
    'icon.none': '(Ninguno)',
    'validation.summary': '{count} campo(s) requieren atención antes de guardar',
    'validation.invalidField': 'Revisa este campo.',
    'validation.invalidScheme': 'Usa una URL https:// válida.',
    'validation.invalidImage': 'Usa una imagen https:// con texto alternativo, ancho y alto.',
    'validation.invalidHeading':
      'Corrige el nivel de encabezado; la página necesita un h1 y sin saltos.',
    'validation.invalidEmbed':
      'Usa un ID de vídeo válido (letras, números, guiones o guiones bajos; 6–64 caracteres).',
    'validation.invalidCoordinates':
      'Usa una latitud entre -90 y 90, longitud entre -180 y 180 y zoom entre 1 y 19.',
    'validation.invalidClass': 'Usa nombres de clase CSS válidos.',
    'validation.invalidCustomCss':
      'Usa solo declaraciones CSS permitidas (ej. color: #fff; padding-top: 1rem;) sin selectores, url() ni !important.',
    'validation.invalidLength': 'El valor está fuera del rango permitido.',
    'validation.invalidColor': 'Usa un color CSS válido.',
    'validation.unknownProperty': 'Este valor no está permitido.',
    'validation.duplicateBlock': 'Dos bloques comparten el mismo id.',
    'validation.invalidRichtext': 'El contenido de texto enriquecido no es válido.',
    'validation.invalidPage': 'No se pudo validar la página.',
  },
};
