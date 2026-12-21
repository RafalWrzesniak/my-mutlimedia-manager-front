import { createContext, useContext, useMemo, useState } from 'react';
import { SessionExpiredError, tooManyRequestsMessage } from '../components/api/httpClient';

const TaskStatusContext = createContext(null);
const TaskActionsContext = createContext(null);

export function TaskStatusProvider({ children }) {
  const [status, setStatus] = useState({ task: '', loading: false });

  const actions = useMemo(
    () => ({
      setTask: (task, loading = false) => setStatus({ task, loading }),
      clearTask: () => setStatus({ task: '', loading: false }),
      setError: (error, message) => {
        if (error instanceof SessionExpiredError) return;
        console.error(error);
        setStatus({ task: tooManyRequestsMessage(error) ?? message, loading: false });
      },
    }),
    [],
  );

  return (
    <TaskActionsContext.Provider value={actions}>
      <TaskStatusContext.Provider value={status}>{children}</TaskStatusContext.Provider>
    </TaskActionsContext.Provider>
  );
}

function useRequiredContext(context, name) {
  const value = useContext(context);
  if (!value) throw new Error(`${name} must be used inside TaskStatusProvider`);
  return value;
}

export const useTaskStatus = () => useRequiredContext(TaskStatusContext, 'useTaskStatus');
export const useTaskActions = () => useRequiredContext(TaskActionsContext, 'useTaskActions');
