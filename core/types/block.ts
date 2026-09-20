// core/types/block.ts
import type { StyleProps, AdvancedProps, CssIdentifier } from './styles';

export interface Block {
  id: CssIdentifier;   // .sb-<id> (I9)
  type: string;        // validado contra BLOCK_TYPES
  content: Record<string, unknown>;
  styles?: StyleProps;
  advanced?: AdvancedProps;
}
