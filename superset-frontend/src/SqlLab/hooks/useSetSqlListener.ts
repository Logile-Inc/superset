/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { queryEditorSetAndSaveSql } from 'src/SqlLab/actions/sqlLab';
import type { SqlLabRootState } from 'src/SqlLab/types';

interface SetSqlMessage {
  type: 'SET_SQL';
  sql: string;
}

function isSetSqlMessage(data: unknown): data is SetSqlMessage {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as Record<string, unknown>;
  return obj.type === 'SET_SQL' && typeof obj.sql === 'string';
}

/**
 * Listens for postMessage events with { type: 'SET_SQL', sql: string }
 * from the Speaql parent frame and injects the SQL into the active
 * SQL Lab editor tab.
 *
 * Guards:
 * - Skips listener registration when not embedded in an iframe
 * - Skips when SPEAQL_ORIGIN is not configured
 * - Rejects messages from non-matching origins
 * - Ignores messages when no active editor tab exists
 */
export default function useSetSqlListener(): void {
  const dispatch = useDispatch();
  const allowedOrigin = useSelector<SqlLabRootState, string | undefined>(
    state => state.common?.conf?.SPEAQL_ORIGIN as string | undefined,
  );
  const activeEditorId = useSelector<SqlLabRootState, string | undefined>(
    state => {
      const { tabHistory } = state.sqlLab;
      return tabHistory.length > 0
        ? tabHistory[tabHistory.length - 1]
        : undefined;
    },
  );

  useEffect(() => {
    if (!allowedOrigin || window.parent === window) return undefined;

    function handleMessage(event: MessageEvent): void {
      if (event.origin !== allowedOrigin) return;
      if (!isSetSqlMessage(event.data)) return;
      if (!activeEditorId) return;
      dispatch(
        queryEditorSetAndSaveSql({ id: activeEditorId }, event.data.sql),
      );
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [allowedOrigin, activeEditorId, dispatch]);
}
