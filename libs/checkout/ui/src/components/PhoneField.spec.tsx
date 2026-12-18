import { fireEvent, render, screen } from '@testing-library/react';
import { PhoneField } from './PhoneField';

describe('PhoneField', () => {
  it('defaults to +57 and shows parsed number', () => {
    render(<PhoneField value="+57 3001234567" onChange={jest.fn()} />);

    expect(screen.getByLabelText('Country code')).toHaveValue('+57');
    expect(screen.getByLabelText('Phone number')).toHaveValue('3001234567');
  });

  it('uses +57 as default country when value is empty', () => {
    render(<PhoneField value="" onChange={jest.fn()} />);

    expect(screen.getByLabelText('Country code')).toHaveValue('+57');
    expect(screen.getByLabelText('Phone number')).toHaveValue('');
  });

  it('composes phone when country changes', () => {
    const onChange = jest.fn();
    render(<PhoneField value="+57 3001234567" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Country code'), {
      target: { value: '+1' },
    });

    expect(onChange).toHaveBeenCalledWith('+1 3001234567');
  });

  it('keeps only digits and composes phone when number changes', () => {
    const onChange = jest.fn();
    render(<PhoneField value="+57" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Phone number'), {
      target: { value: '300-123 45ab' },
    });

    expect(onChange).toHaveBeenCalledWith('+57 30012345');
  });
});
