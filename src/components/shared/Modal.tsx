import React from "react";
import { Icon } from "../ui/Icon";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-background/50 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest rounded-xl shadow-glass w-full max-w-lg overflow-hidden flex flex-col max-h-full">
        <div className="flex justify-between items-center p-4 border-b border-outline-variant">
          <h2 className="text-lg font-semibold text-on-surface">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-surface-container text-on-surface-variant transition-colors">
            <Icon name="close" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
