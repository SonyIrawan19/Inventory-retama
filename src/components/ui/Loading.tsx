import { Loader2 } from 'lucide-react';

interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
}

const sizeStyles = {
  sm: 'w-4 h-4',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
};

export function Loading({ size = 'md', text = 'Memuat...' }: LoadingProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <Loader2 className={`${sizeStyles[size]} animate-spin text-blue-600`} />
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{text}</p>
    </div>
  );
}

export function LoadingOverlay({ text = 'Memuat...' }: { text?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
      <div className="flex flex-col items-center">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">{text}</p>
      </div>
    </div>
  );
}

export function LoadingSpinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return <Loader2 className={`${sizeStyles[size]} animate-spin text-blue-600`} />;
}
