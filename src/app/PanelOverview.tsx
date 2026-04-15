import * as React from 'react';
import { ArrowDown, ArrowUp, Link as LinkIcon } from 'react-feather';

import useTraffic from '~/hooks/useTraffic';
import { useConnectionSummary } from '~/modules/home/hooks';
import { formatTrafficRate } from '~/modules/home/utils';
import { ClashAPIConfig } from '~/types';

import s from './PanelOverview.module.scss';

type Props = {
  apiConfig: ClashAPIConfig;
  onOpenConnections?: () => void;
};

export default function PanelOverview({ apiConfig, onOpenConnections }: Props) {
  const traffic = useTraffic(apiConfig);
  const { connNumber } = useConnectionSummary(apiConfig);
  const up = formatTrafficRate(traffic.up[traffic.up.length - 1] || 0);
  const down = formatTrafficRate(traffic.down[traffic.down.length - 1] || 0);

  return (
    <div
      className={`${s.overview} ${onOpenConnections ? s.clickable : ''}`}
      onClick={onOpenConnections}
      role={onOpenConnections ? 'button' : undefined}
      tabIndex={onOpenConnections ? 0 : undefined}
      onKeyDown={
        onOpenConnections
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenConnections();
              }
            }
          : undefined
      }
    >
      <div className={s.cell}>
        <ArrowDown size={14} className={s.iconDown} />
        <span className={s.value}>{down}</span>
      </div>
      <div className={s.cell}>
        <ArrowUp size={14} className={s.iconUp} />
        <span className={s.value}>{up}</span>
      </div>
      <div className={s.cell}>
        <LinkIcon size={14} className={s.iconConn} />
        <span className={s.value}>{connNumber}</span>
      </div>
    </div>
  );
}
