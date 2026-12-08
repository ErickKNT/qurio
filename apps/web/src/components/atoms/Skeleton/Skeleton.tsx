import React from 'react';
import { cn } from '@/lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'rect' | 'text' | 'circle';
}

const variantClasses: Record<NonNullable<SkeletonProps['variant']>, string> = {
  rect: 'rounded-xl',
  text: 'h-3.5 rounded-md',
  circle: 'rounded-full',
};

export const Skeleton: React.FC<SkeletonProps> = ({
  variant = 'rect',
  className,
  ...props
}) => {
  return (
    <div
      aria-hidden="true"
      className={cn('qurio-skeleton', variantClasses[variant], className)}
      {...props}
    />
  );
};
