import './Connections.css';

import React from 'react';
import { Pause, Play, X as IconClose } from 'react-feather';
import { useTranslation } from 'react-i18next';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';

import {
  useConnectionColumns,
  useConnectionFilters,
  useConnectionsStream,
  useSourceMapState,
} from '~/modules/connections/hooks';
import { FormattedConn } from '~/store/connections';
import { ClashAPIConfig } from '~/types';

import s from './Connections.module.scss';
import ConnectionTable from './ConnectionTable';
import Input from './Input';
import ModalCloseAllConnections from './ModalCloseAllConnections';

const { useState, useCallback, useRef, useLayoutEffect } = React;

function ConnQty({ qty }) {
  return qty < 100 ? '' + qty : '99+';
}

type Props = {
  apiConfig: ClashAPIConfig;
};

export default function Connections({ apiConfig }: Props) {
  const { t } = useTranslation();
  const { hiddenColumns, columns } = useConnectionColumns();

  const { sourceMap } = useSourceMapState();
  const { conns, closedConns, isRefreshPaused, toggleIsRefreshPaused, closeAllConnections } =
    useConnectionsStream(apiConfig, sourceMap);
  const {
    filterKeyword,
    setFilterKeyword,
    filteredConns,
    filteredClosedConns,
  } = useConnectionFilters({ conns, closedConns, sourceMap, t });

  const [isCloseAllModalOpen, setIsCloseAllModalOpen] = useState(false);
  const openCloseAllModal = useCallback(() => setIsCloseAllModalOpen(true), []);
  const closeCloseAllModal = useCallback(() => setIsCloseAllModalOpen(false), []);
  const handleCloseAllConnections = useCallback(() => {
    closeAllConnections();
    closeCloseAllModal();
  }, [closeAllConnections, closeCloseAllModal]);

  // Measure actual available height for the connection list
  const contentRef = useRef<HTMLDivElement>(null);
  const [listHeight, setListHeight] = useState(300);
  useLayoutEffect(() => {
    const measure = () => {
      if (contentRef.current) {
        setListHeight(contentRef.current.clientHeight);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (contentRef.current) ro.observe(contentRef.current);
    return () => ro.disconnect();
  }, []);

  const renderTableOrPlaceholder = (conns: FormattedConn[], height: number) =>
    conns.length > 0 ? (
      <ConnectionTable
        data={conns}
        columns={columns}
        hiddenColumns={hiddenColumns}
        height={height}
        apiConfig={apiConfig}
      />
    ) : (
      <div className={s.placeHolder}>
        <span style={{ fontSize: 12, color: 'var(--ctp-subtext0)' }}>暂无连接</span>
      </div>
    );

  return (
    <div className={s.connRoot}>
      <Tabs className={s.connTabs}>
        <div className={s.panelToolbar}>
          <TabList className={s.tabList}>
            <Tab>
              <span>{t('Active')}</span>
              <span className={s.connQty}>
                {/* @ts-expect-error ts-migrate(2786) */}
                <ConnQty qty={filteredConns.length} />
              </span>
            </Tab>
            <Tab>
              <span>{t('Closed')}</span>
              <span className={s.connQty}>
                {/* @ts-expect-error ts-migrate(2786) */}
                <ConnQty qty={filteredClosedConns.length} />
              </span>
            </Tab>
          </TabList>
          <button
            className={s.toolbarBtn}
            onClick={openCloseAllModal}
            title={t('close_all_connections')}
          >
            <IconClose size={14} />
          </button>
        </div>
        <div className={s.panelSearchRow}>
          <Input
            type="text"
            name="filter"
            autoComplete="off"
            className={s.input}
            value={filterKeyword}
            placeholder={t('Search')}
            onChange={(e) => setFilterKeyword(e.target.value)}
          />
        </div>
        <div ref={contentRef} className={s.contentWrapper}>
          <TabPanel>
            {renderTableOrPlaceholder(filteredConns, listHeight)}
          </TabPanel>
          <TabPanel>
            {renderTableOrPlaceholder(filteredClosedConns, listHeight)}
          </TabPanel>
        </div>
        <ModalCloseAllConnections
          isOpen={isCloseAllModalOpen}
          primaryButtonOnTap={handleCloseAllConnections}
          onRequestClose={closeCloseAllModal}
        />
      </Tabs>
    </div>
  );
}
