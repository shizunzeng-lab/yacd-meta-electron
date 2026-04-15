import * as React from 'react';
import { X } from 'react-feather';

import Connections from '~/components/Connections';
import { ClashAPIConfig } from '~/types';

import s from './ConnectionsOverlay.module.scss';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  apiConfig: ClashAPIConfig;
};

export default function ConnectionsOverlay({ isOpen, onClose, apiConfig }: Props) {
  return (
    <div className={`${s.overlay} ${isOpen ? s.overlayOpen : ''}`}>
      <div className={s.header}>
        <span className={s.title}>连接</span>
        <button className={s.closeBtn} onClick={onClose} title="关闭">
          <X size={14} />
        </button>
      </div>
      <div className={s.content}>
        {isOpen && <Connections apiConfig={apiConfig} />}
      </div>
    </div>
  );
}
