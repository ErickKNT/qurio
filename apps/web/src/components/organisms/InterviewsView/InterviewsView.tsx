import React, { useEffect } from 'react';
import { useInterviewSession } from '@/hooks/useInterviewSession';
import { InterviewsLobbyView } from '@/components/organisms/InterviewsLobbyView/InterviewsLobbyView';
import { InterviewSessionWorkspace } from '@/components/organisms/InterviewSessionWorkspace/InterviewSessionWorkspace';
import { InterviewPostMortemView } from '@/components/organisms/InterviewPostMortemView/InterviewPostMortemView';

export interface InterviewsViewProps {
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  onInterviewActiveChange?: (isActive: boolean) => void;
  onSelectTrack?: (trackSlug: string) => void;
}

export const InterviewsView: React.FC<InterviewsViewProps> = ({
  isAuthenticated,
  onOpenAuth,
  onInterviewActiveChange,
  onSelectTrack,
}) => {
  const {
    templates,
    sessions,
    activeSession,
    activeChallengeIndex,
    draftSqlByChallenge,
    remainingSeconds,
    isLoadingLobby,
    isStarting,
    isExecuting,
    lobbyError,
    isSessionInProgress,
    executionStatus,
    executionTime,
    rowCount,
    resultColumns,
    resultRows,
    resultError,
    resultDiff,
    resultMessage,
    isTrialResult,
    startSession,
    openSession,
    backToLobby,
    selectChallenge,
    updateDraftSql,
    runActiveQuery,
    submitActiveChallenge,
    finishActiveSession,
  } = useInterviewSession(isAuthenticated);

  useEffect(() => {
    onInterviewActiveChange?.(isSessionInProgress);
    return () => onInterviewActiveChange?.(false);
  }, [isSessionInProgress, onInterviewActiveChange]);

  if (activeSession && activeSession.status === 'in_progress') {
    const activeCh = activeSession.challenges[activeChallengeIndex];
    const draftSql = activeCh ? (draftSqlByChallenge[activeCh.id] ?? activeCh.last_sql ?? '') : '';
    return (
      <InterviewSessionWorkspace
        session={activeSession}
        activeChallengeIndex={activeChallengeIndex}
        draftSql={draftSql}
        remainingSeconds={remainingSeconds}
        isExecuting={isExecuting}
        executionStatus={executionStatus}
        executionTime={executionTime}
        rowCount={rowCount}
        resultColumns={resultColumns}
        resultRows={resultRows}
        resultError={resultError}
        resultDiff={resultDiff}
        resultMessage={resultMessage}
        isTrialResult={isTrialResult}
        onSelectChallenge={selectChallenge}
        onChangeSql={(sql) => activeCh && updateDraftSql(activeCh.id, sql)}
        onRunQuery={runActiveQuery}
        onSubmitChallenge={submitActiveChallenge}
        onFinishSession={finishActiveSession}
      />
    );
  }

  if (activeSession && (activeSession.status === 'completed' || activeSession.status === 'expired')) {
    return (
      <InterviewPostMortemView
        session={activeSession}
        onBackToLobby={backToLobby}
        onRetryTemplate={startSession}
        onSelectTrack={onSelectTrack}
      />
    );
  }

  return (
    <InterviewsLobbyView
      isAuthenticated={isAuthenticated}
      templates={templates}
      sessions={sessions}
      isLoading={isLoadingLobby}
      isStarting={isStarting}
      error={lobbyError}
      onStartTemplate={startSession}
      onOpenSession={openSession}
      onOpenAuth={onOpenAuth}
    />
  );
};
