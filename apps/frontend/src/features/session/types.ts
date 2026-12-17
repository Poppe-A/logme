import type { Dayjs } from 'dayjs';
import type { Exercise } from '../exercise/exerciseApi';
import type { Sport } from '../sport/sportApi';
import type { Set } from '../set/types';
import type { Control, FieldValues } from 'react-hook-form';
import type { ISelectItem } from '../../components/form/FormSelect';

export interface CreateSessionDto {
  sportId: Sport['id'];
  name: string;
  description?: 'string';
  startDate: Date;
  exercises?: Exercise['id'][];
}

export interface UpdateSessionDto {
  sessionId: Session['id'];
  description?: Session['description'];
  name?: Session['name'];
  startDate?: Date;
  endDate?: Date;
  exercises?: Exercise['id'][];
}

export interface Session {
  id: number;
  name: string;
  isFinished: boolean;
  startDate: Date;
  sport: Sport;
  endDate?: Date;
  description?: string;
  sessionExercises?: SessionExercise[];
}

export interface SessionExercise {
  id: number;
  exercise: Exercise;
  earlierSessionsWithSets?: EarlierSessionForInformation[];
  comment: string;
  order: number;
}

export interface INewSessionFormData {
  name: Session['name'];
  startDate: Dayjs;
  sportId: Sport['id'] | undefined;
  exercises: ISelectItem[];
}

export interface FormSet {
  id?: Set['id'];
  repetitions: Set['repetitions'];
  weight?: Set['weight'];
}

export interface FormValue {
  sets: FormSet[];
}

export interface IReorderSessionExercise {
  id: SessionExercise['id'];
  order: SessionExercise['order'];
}

export interface ISetRow<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  index: number;
  isNew?: boolean;
  onDelete?: () => void;
  disabled?: boolean;
}

export interface EarlierSessionForInformation {
  name: Session['name'];
  startDate: Session['startDate'];
  comment: SessionExercise['comment'];
  sets: Set[];
}

export interface UpdateSessionExerciseCommentDto {
  id: SessionExercise['id'];
  sessionId: Session['id'];
  comment: SessionExercise['comment'];
}

export interface CreateSessionExerciseDto {
  sessionId: Session['id'];
  exerciseId: Exercise['id'];
}

export interface DeleteSessionExerciseDto {
  sessionId: Session['id'];
  sessionExerciseId: SessionExercise['id'];
}

export interface ReorderSessionExerciseDto {
  sessionId: Session['id'];
  reorderedPartialSessionExercises: Array<Pick<SessionExercise, 'id'>>;
}
