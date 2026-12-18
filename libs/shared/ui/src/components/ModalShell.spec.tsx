import { render, screen } from '@testing-library/react';
import { ModalShell } from './ModalShell';

describe('ModalShell', () => {
  it('base: renders children with dialog role', () => {
    render(
      <ModalShell ariaLabel="Demo">
        <div>content</div>
      </ModalShell>,
    );
    expect(screen.getByRole('dialog', { name: 'Demo' })).toBeInTheDocument();
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  it('execution: renders updated content when rerendered', () => {
    const { rerender } = render(
      <ModalShell ariaLabel="Demo">
        <div>first</div>
      </ModalShell>,
    );
    expect(screen.getByText('first')).toBeInTheDocument();
    rerender(
      <ModalShell ariaLabel="Demo">
        <div>second</div>
      </ModalShell>,
    );
    expect(screen.getByText('second')).toBeInTheDocument();
    expect(screen.queryByText('first')).not.toBeInTheDocument();
  });
});
