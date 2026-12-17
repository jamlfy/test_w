export function LoadingCard() {
  return <div className="card" style={{ padding: 24 }}>Cargando producto...</div>;
}

export function ErrorCard() {
  return <div className="card" style={{ padding: 24 }}>No se pudo cargar el producto. Verifica API/DB.</div>;
}
