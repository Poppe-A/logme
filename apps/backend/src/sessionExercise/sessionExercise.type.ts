import { Exercise } from '../exercise/exercise.entity';
import { Session } from '../session/session.entity';
import { Set } from '../set/set.entity';
import { SessionExercise } from './sessionExercise.entity';

export interface CreateSessionExerciseDto {
  session: {
    id: Session['id'];
  };
  exercise: {
    id: Exercise['id'];
  };
}

export type CreateSessionWithOrderDto = CreateSessionExerciseDto & {
  order: number;
};

export interface EarlierSessionForInformation {
  name: Session['name'];
  startDate: Session['startDate'];
  sets: Set[];
}

export interface UpsertCommentDto {
  comment: string;
}

export interface ReorderSessionExerciseDto {
  reorderedPartialSessionExercises: Array<Pick<SessionExercise, 'id'>>;
}
