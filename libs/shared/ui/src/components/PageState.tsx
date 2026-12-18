export function LoadingCard() {
  return (
    <div className="card" style={{ padding: 24 }}>
      Loading product...
    </div>
  );
}

export function ErrorCard() {
  return (
    <div className="card" style={{ padding: 24 }}>
      Could not load product. Check API/DB.
    </div>
  );
}
