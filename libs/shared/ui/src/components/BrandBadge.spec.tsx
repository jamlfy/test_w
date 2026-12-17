import { render, screen } from '@testing-library/react';
import { BrandBadge } from './BrandBadge';

describe('BrandBadge', () => {
  it('renders nothing when brand is empty', () => {
    const { container } = render(<BrandBadge brand="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders brand label', () => {
    render(<BrandBadge brand="VISA" />);
    expect(screen.getByText('VISA')).toBeInTheDocument();
  });
});
