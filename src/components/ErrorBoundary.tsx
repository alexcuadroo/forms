import { Component, type ErrorInfo, type ReactNode } from "react";

/** Evita la pantalla en blanco si falla un render o la carga de un módulo. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="shell">
        <div className="empty" role="alert">
          <h1>Algo salió mal</h1>
          <p>No pudimos mostrar esta pantalla. Volvé a cargarla para continuar.</p>
          <button className="primary" onClick={() => location.reload()}>Volver a cargar</button>
        </div>
      </main>
    );
  }
}
