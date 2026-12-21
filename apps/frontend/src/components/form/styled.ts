import { FormControlLabel, styled, TextField } from '@mui/material';
import { FIELD_WIDTH } from './constants';
import type { FieldWidth } from './types';

// Composants stylés partagés, isolés des fichiers de composants React
// (react-refresh : un fichier de composant ne doit exporter que des composants).

type StyledMobileProps = {
  width?: FieldWidth;
};

export const StyledTextField = styled(TextField, {
  shouldForwardProp: prop => prop !== 'width',
})<StyledMobileProps>`
  min-width: 4rem;
  width: ${({ width }) => {
    if (width) {
      return FIELD_WIDTH[width];
    }
  }};
`;

export const StyledFormControlLabel = styled(FormControlLabel)`
  width: 100%;
  display: flex;
  justify-content: space-between;
  margin: 0;
  & .MuiFormControlLabel-label {
    text-align: left;
  }
`;
