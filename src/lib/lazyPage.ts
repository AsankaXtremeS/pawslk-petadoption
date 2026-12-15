import { createElement, lazy, type ComponentType } from 'react';

type PageModule<P> = { default: ComponentType<P> };

export type LazyPage<P = object> = ComponentType<P> & {
  /** Starts (or reuses) the chunk download; resolves once the page can render without suspending. */
  preload: () => Promise<PageModule<P>>;
};

/**
 * Like React.lazy, but with preload(). Once the module has loaded, the page
 * renders directly instead of through React.lazy, so it never suspends. That
 * lets the first render (and hydration of prerendered HTML) show the real page
 * instead of a loading fallback, and lets the build prerender pages with
 * renderToString.
 */
export function lazyPage<P extends object = object>(factory: () => Promise<PageModule<P>>): LazyPage<P> {
  let loaded: ComponentType<P> | undefined;
  let pending: Promise<PageModule<P>> | undefined;
  const preload = () => {
    pending ??= factory().then((mod) => {
      loaded = mod.default;
      return mod;
    });
    return pending;
  };
  const Lazy = lazy(preload);
  const Page = (props: P) => createElement((loaded ?? Lazy) as ComponentType<P>, props);
  Page.preload = preload;
  return Page as LazyPage<P>;
}
