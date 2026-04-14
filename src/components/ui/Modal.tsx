import React, { useEffect, useRef, useState } from 'react';
import { XMarkIcon } from './icons';

interface ModalProps {
    onClose: () => void;
    children: React.ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({ onClose, children, size = 'md' }) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [isClosing, setIsClosing] = useState(false);

    const sizeClasses = {
        sm: 'max-w-sm',
        md: 'max-w-lg',
        lg: 'max-w-2xl',
        xl: 'max-w-5xl',
    };

    useEffect(() => {
        // Trigger entrance animation
        requestAnimationFrame(() => setIsVisible(true));

        // Prevent body scroll
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, []);

    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            onClose();
        }, 150);
    };

    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                handleClose();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, []);

    const handleOverlayClick = (event: React.MouseEvent) => {
        if (event.target === overlayRef.current) {
            handleClose();
        }
    };

    return (
        <div
            ref={overlayRef}
            onClick={handleOverlayClick}
            className={`fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 transition-all duration-200 ease-out ${
                isVisible && !isClosing ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
            }}
        >
            <div
                ref={modalRef}
                className={`relative w-full ${sizeClasses[size]} bg-card rounded-2xl border border-border overflow-hidden transition-all duration-200 ease-out ${
                    isVisible && !isClosing
                        ? 'opacity-100 scale-100 translate-y-0'
                        : 'opacity-0 scale-[0.98] translate-y-2'
                }`}
                style={{
                    maxHeight: 'calc(100vh - 2rem)',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)',
                }}
            >
                {/* Premium close button */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 z-10 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all duration-150"
                    aria-label="Close"
                >
                    <XMarkIcon />
                </button>

                {/* Content with premium scrollbar */}
                <div
                    className="overflow-y-auto custom-scrollbar overscroll-contain"
                    style={{ maxHeight: 'calc(100vh - 2rem)' }}
                >
                    <div className="p-6 sm:p-8">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
};
