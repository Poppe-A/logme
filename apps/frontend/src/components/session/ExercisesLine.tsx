import { Box, Chip, styled } from '@mui/material';
import type { SessionExercise } from '../../features/session/types';

const StyledExercisesLine = styled(Box)`
  display: flex;
  flex-direction: row;
  gap: 1rem;
  margin-top: 0.5rem;
  width: 100%;
  /* auto : la barre n'apparaît que si les étiquettes débordent (scroll l'affichait toujours) */
  overflow-x: auto;
  padding-bottom: 4px;
  /* Barre fine et discrète, aux couleurs du thème */
  scrollbar-width: thin;
  scrollbar-color: ${({ theme }) => theme.palette.divider} transparent;
`;

interface ExercisesLineProps {
  sessionExercises?: SessionExercise[];
}

export const ExercisesLine: React.FC<ExercisesLineProps> = ({
  sessionExercises = [],
}) => (
  <StyledExercisesLine>
    {sessionExercises.map(sessionExercise => (
      <Chip
        key={sessionExercise.id}
        label={sessionExercise.exercise.name}
        size="small"
      />
    ))}
  </StyledExercisesLine>
);
