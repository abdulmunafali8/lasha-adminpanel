export type Ts = { toMillis(): number } | undefined;

export interface Activity {
  id: string;
  competitionId: string;
  homePlayer: string;
  awayPlayer: string;
  createdAt?: { toMillis(): number };
}

export interface Competition {
  id: string;
  name: string;
  organizerName?: string;
  status?: string;
  isPrivate?: boolean;
  ownerId?: string;
  createdAt?: Ts;
  followers?: string[];
  views?: number;
  parentId?: string;
}

export interface Us {
  id: string;
  name: string;
  email: string;
  role: string;
  country?: string;
  region?: string;
  createdAt?: Ts;
  suspended?: boolean;
  deleted?: boolean;
  photoURL?: string | null;
}

export interface Nt {
  id: string;
  title: string;
  body: string;
  createdAt?: Ts;
  targetUid?: string | null;
  targetIds?: string[] | null;
}
