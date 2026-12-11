"use client";

import { Component, type ReactNode } from "react";

// Si le modèle 3D ne se charge pas (réseau, décodage, WebGL), on bascule sur les photos au lieu de casser la page.
export class ViewerErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("Visualiseur 3D indisponible, repli sur les photos :", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
