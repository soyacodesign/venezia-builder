import type { Component } from 'svelte';
import * as icons from '@lucide/svelte';

export const iconMap: Record<string, Component> = {
  layout: icons.Layout as unknown as Component,
  check: icons.Check as unknown as Component,
  star: icons.Star as unknown as Component,
  phone: icons.Phone as unknown as Component,
  mail: icons.Mail as unknown as Component,
  'map-pin': icons.MapPin as unknown as Component,
  heart: icons.Heart as unknown as Component,
  user: icons.User as unknown as Component,
  arrowRight: icons.ArrowRight as unknown as Component,
  list: icons.List as unknown as Component,
  globe: icons.Globe as unknown as Component,
  'share-2': icons.Share2 as unknown as Component,
  'message-circle': icons.MessageCircle as unknown as Component,
  'at-sign': icons.AtSign as unknown as Component,
};
