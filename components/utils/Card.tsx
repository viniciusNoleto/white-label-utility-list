import React from 'react';

import { cn } from '@/src/libs/utils';

export type UtilsCardProps = React.ComponentPropsWithoutRef<'section'> & {
  noPadding?: boolean;
  noBorder?: boolean;
  background?: string;
};

export function UtilsCard({
  background = 'bg-white dark:bg-neutral-900',
  className,
  children,
  noPadding,
  noBorder,
  ...props }: UtilsCardProps
) {
  return (
    <section
      className={
        cn(
          'rounded-md shadow-[0_1px_2px_rgb(15_32_55/0.04)] dark:shadow-none',
          !noPadding && 'p-6',
          !noBorder && 'border border-gray-200 dark:border-neutral-800',
          background,
          className
        )
      }
      {...props}
    >
      {children}
    </section>
  );
}
