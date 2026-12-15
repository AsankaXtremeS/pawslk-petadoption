// React 18 passes the lowercase `fetchpriority` attribute straight to the DOM
// (camel-case `fetchPriority` is only recognised from React 19, and warns in 18),
// but its types only declare the camel-case name. Declare the lowercase one.
import 'react';

declare module 'react' {
  interface ImgHTMLAttributes<T> {
    fetchpriority?: 'high' | 'low' | 'auto';
  }
}
