import { useMemo } from "react";
import { collection, query, limit } from "firebase/firestore";
import { db } from "./firebase";
import { useLive } from "./hooks";

interface RelComp {
  id: string;
  ownerId?: string;
  followers?: string[];
}

export function useRelevantIds(uid?: string | null) {
  const q = useMemo(
    () => (uid ? query(collection(db, "competitions"), limit(300)) : null),
    [uid]
  );

  const res = useLive<RelComp>(q);

  const ids = useMemo(() => {
    const set = new Set<string>();
    if (!uid) return set;
    for (const c of res.d) {
      if (
        c.ownerId === uid ||
        (Array.isArray(c.followers) && c.followers.includes(uid))
      ) {
        set.add(c.id);
      }
    }
    return set;
  }, [res.d, uid]);

  return { ids, loading: res.loading };
}
