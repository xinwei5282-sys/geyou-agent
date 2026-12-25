import { type ComponentType, type ReactNode } from 'react';
import type { Notice, PageProps } from './types';

// 仅演示工作区提供艺术照组件，正式入口保持原有讣告流程。
export type ArtPhoto = { src: string; tone?: number };
export type WizardProps = Pick<PageProps, 'update'> & {
  key?:string;
  notice: Notice;
  change: (n: Notice) => void;
  customerControls: ReactNode;
  portraitControl: ReactNode;
  original?: string;
  busy: boolean;
  phone: string;
  staffId: string;
  existing: boolean;
  back: () => void;
  profile?: import('./agentTypes').AgentProfile;
  confirmed: boolean;
  confirmContent: (ok: boolean) => void;
  save: (publish: boolean) => void;
};
export type ArtSlots = {
  Music?: ComponentType<{id?:string}>;
  Cover?: ComponentType<{photo: ArtPhoto; className?: string}>;
  Wizard?: ComponentType<WizardProps>;
  Editor: ComponentType<{
    photos: ArtPhoto[];
    original?: string;
    enabled: boolean;
    change: (photos: ArtPhoto[]) => void;
  }>;
  Gallery: ComponentType<{ photos: ArtPhoto[] }>;
  Preview: ComponentType<{ notice: Notice; phone: string; close: () => void }>;
};
