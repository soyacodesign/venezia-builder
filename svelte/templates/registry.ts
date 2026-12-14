// svelte/templates/registry.ts
import type { SavedPage } from '../../core/types/page';
import type { MessageKey } from '../i18n/messages';
import traditionalGym from '../../templates/traditional_gym.json';
import crossfitBox from '../../templates/crossfit_box.json';
import yogaPilates from '../../templates/yoga_pilates.json';
import martialArts from '../../templates/martial_arts.json';

export interface BlockTemplate {
  id: string;
  nameKey: MessageKey;
  descriptionKey: MessageKey;
  page: SavedPage;
}

export const blockTemplates: BlockTemplate[] = [
  {
    id: 'traditional_gym',
    nameKey: 'templates.traditional_gym.name',
    descriptionKey: 'templates.traditional_gym.description',
    page: traditionalGym as unknown as SavedPage,
  },
  {
    id: 'crossfit_box',
    nameKey: 'templates.crossfit_box.name',
    descriptionKey: 'templates.crossfit_box.description',
    page: crossfitBox as unknown as SavedPage,
  },
  {
    id: 'yoga_pilates',
    nameKey: 'templates.yoga_pilates.name',
    descriptionKey: 'templates.yoga_pilates.description',
    page: yogaPilates as unknown as SavedPage,
  },
  {
    id: 'martial_arts',
    nameKey: 'templates.martial_arts.name',
    descriptionKey: 'templates.martial_arts.description',
    page: martialArts as unknown as SavedPage,
  },
];

export function getBlockTemplate(id: string): BlockTemplate | undefined {
  return blockTemplates.find((template) => template.id === id);
}
