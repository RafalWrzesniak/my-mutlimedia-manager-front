import { useState } from 'react';
import { SessionExpiredError } from '../api/httpClient';

const TaskService = () => {
  const [currentTask, setCurrentTask] = useState('');
  const [loading, setLoading] = useState(false);

  const setTask = (task, loading = false) => {
    setCurrentTask(task);
    setLoading(loading);
  };

  const getTask = () => {
    return currentTask;
  };

  const getLoading = () => {
    return loading;
  };

  // Shows `message` for a failed request. A expired session already sent the user to the login form
  // with its own message, so it is not overwritten.
  const setError = (error, message) => {
    if (error instanceof SessionExpiredError) {
      return;
    }
    console.error(error);
    setTask(message);
  };

  const clearTask = () => {
    setCurrentTask('');
    setLoading(false);
  };

  return {
    setTask,
    setError,
    getTask,
    getLoading,
    clearTask
  };
};

export default TaskService;
