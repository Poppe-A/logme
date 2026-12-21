import { Switch } from '@mui/material';
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { type FieldWidth } from './types';
import { StyledFormControlLabel } from './styled';

interface IFormSwitch<T extends FieldValues> {
  label: string;
  name: Path<T>;
  control?: Control<T>;
  required?: boolean;
  fullWidth?: boolean;
  size?: 'small' | 'medium';
  width?: FieldWidth;
  onBlur?: () => void;
  disabled?: boolean;
}

export function FormSwitch<T extends FieldValues>({
  control,
  label,
  name,
  //   size = 'medium',
  //   fullWidth = false,
  //   required = false,
  //   width,
  //   onBlur,
  disabled,
}: IFormSwitch<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { onChange, value } }) => (
        <StyledFormControlLabel
          disabled={disabled}
          labelPlacement="start" // todo use enum
          control={
            <Switch
              checked={value}
              onChange={ev => onChange(ev.target.checked)}
            />
          }
          label={label}
        />
      )}
    />
  );
}
