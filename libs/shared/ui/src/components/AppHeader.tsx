import './AppHeader.scss';
interface Props {
  email: string | null;
}

export function AppHeader({ email }: Props) {
  return (
    <header className="topbar">
      <div className="brand">
        store<span>.</span>
      </div>
      <div className="topbar-right">
        {email ? (
          <span className="user-pill">{email}</span>
        ) : (
          <span className="user-pill muted">Connecting...</span>
        )}
      </div>
    </header>
  );
}
