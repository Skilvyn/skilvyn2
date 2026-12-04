import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  deps: unknown[],
  enabled = true
): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: enabled,
    error: null,
  });

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    fetcher()
      .then((data) => {
        if (!cancelled) {
          setState({ data, loading: false, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({
            data: null,
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load data.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}

export function useStudentAsync<T>(
  fetcher: (ctx: NonNullable<ReturnType<typeof useAuth>['studentContext']>) => Promise<T>
) {
  const { studentContext } = useAuth();
  return useAsyncData(
    () => {
      if (!studentContext) throw new Error('Student context unavailable.');
      return fetcher(studentContext);
    },
    [studentContext],
    Boolean(studentContext)
  );
}

export function useSchoolAsync<T>(
  fetcher: (ctx: NonNullable<ReturnType<typeof useAuth>['schoolContext']>) => Promise<T>
) {
  const { schoolContext } = useAuth();
  return useAsyncData(
    () => {
      if (!schoolContext) throw new Error('School context unavailable.');
      return fetcher(schoolContext);
    },
    [schoolContext],
    Boolean(schoolContext)
  );
}
