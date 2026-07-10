import React from "react";

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-screen place-items-center bg-brand-900 p-8 text-white">
          <div className="max-w-xl rounded-2xl border border-rose-300/30 bg-white/10 p-6 shadow-2xl">
            <p className="text-sm uppercase tracking-[0.24em] text-rose-200">Error de interfaz</p>
            <h1 className="mt-3 text-2xl font-semibold">No se pudo cargar la pantalla.</h1>
            <p className="mt-3 text-sm text-slate-200">{this.state.error.message}</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
