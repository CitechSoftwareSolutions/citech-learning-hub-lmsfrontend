"use client";

import React from "react";

interface ProtectedTextProps {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  as?: React.ElementType;
}

/**
 * ProtectedText
 *
 * Anti-copy UX deterrence wrapper for student-facing examination content.
 * Disables text selection, clipboard copy events, and contextual right-click menu
 * strictly within this element's boundary.
 *
 * NOTE: This is a UX deterrent against casual copy/paste/sharing, not unbreakable DRM.
 * A determined user can still screenshot, print screen, or inspect DOM source.
 */
export const ProtectedText: React.FC<ProtectedTextProps> = ({
  children,
  className = "",
  disabled = false,
  as: Component = "div",
}) => {
  const handleCopy = (e: React.ClipboardEvent) => {
    if (!disabled) {
      e.preventDefault();
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!disabled) {
      e.preventDefault();
    }
  };

  const style: React.CSSProperties = disabled
    ? {}
    : {
        userSelect: "none",
        WebkitUserSelect: "none",
        MozUserSelect: "none",
        msUserSelect: "none",
      };

  return (
    <Component
      onCopy={handleCopy}
      onContextMenu={handleContextMenu}
      style={style}
      className={`${className} ${!disabled ? "select-none cursor-default" : ""}`}
    >
      {children}
    </Component>
  );
};

export default ProtectedText;
