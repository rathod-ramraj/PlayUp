import { useLayoutEffect } from 'react';

/**
 * Sets page-specific body / html classes synchronously before paint and cleans them up on route unmount.
 */
export function usePageScope(bodyClass, title) {
  useLayoutEffect(() => {
    const htmlClass = `${bodyClass}-html`;
    document.body.classList.add(bodyClass);
    document.documentElement.classList.add(htmlClass);
    if (title) document.title = title;

    return () => {
      document.body.classList.remove(bodyClass);
      document.documentElement.classList.remove(htmlClass);
    };
  }, [bodyClass, title]);
}
