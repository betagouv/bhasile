export const containerClasses =
  "bg-lifted-grey rounded-lg border border-default-grey print:border-none print:bg-transparent print:p-0";

export const headerCellClasses =
  "[&_th]:uppercase [&_th_small]:block [&_th]:py-2 [&_th]:px-4 [&_th]:text-center [&_th]:text-xs";

export const dataCellClasses = "[&_td]:px-4 [&_td]:text-center [&_td]:text-sm";

export const headDataCellPaddingClasses = "[&_td]:py-2";

export const bodyDataCellPaddingClasses = "[&>tr>td]:py-1";

export const borderClasses =
  "[&_tr]:border-b [&_tbody_tr:last-child]:border-b-0 [&_tr]:border-default-grey [&_th]:border-default-grey [&_td]:border-default-grey";

export const stickyLayoutClasses =
  "table-fixed w-[max(100%,calc(var(--first-column-width)_+_var(--value-columns)_*_8.25rem))]";

export const stickyFirstCellClasses =
  "[&_tr>*:first-child]:sticky [&_tr>*:first-child]:left-0 [&_tr>*:first-child]:z-20 [&_tr>*:first-child]:bg-white";

export const stickyShadowClasses = [
  "[&_tr>*:first-child:has(+*)]:before:content-[''] [&_tr>*:first-child:has(+*)]:before:pointer-events-none",
  "[&_tr>*:first-child:has(+*)]:before:absolute [&_tr>*:first-child:has(+*)]:before:inset-y-0 [&_tr>*:first-child:has(+*)]:before:right-[-6em] [&_tr>*:first-child:has(+*)]:before:w-[6em]",
  "[&_tr>*:first-child:has(+*)]:before:bg-linear-to-l [&_tr>*:first-child:has(+*)]:before:from-transparent [&_tr>*:first-child:has(+*)]:before:to-white",
  "[&_tr>*:first-child:has(+*)]:before:opacity-0 [&_tr>*:first-child:has(+*)]:before:transition-opacity [&_tr>*:first-child:has(+*)]:before:duration-30",
  "data-scrolled:[&_tr>*:first-child:has(+*)]:before:opacity-100",
];

export const stickyRightBorderClasses = [
  "[&_tr>*:first-child:has(+*)]:after:content-[''] [&_tr>*:first-child:has(+*)]:after:pointer-events-none",
  "[&_tr>*:first-child:has(+*)]:after:absolute [&_tr>*:first-child:has(+*)]:after:inset-y-0 [&_tr>*:first-child:has(+*)]:after:right-0",
  "[&_tr>*:first-child:has(+*)]:after:border-r [&_tr>*:first-child:has(+*)]:after:border-default-grey",
];

export const printClasses = [
  "print:w-full print:max-w-full print:table-auto",
  "print:[&_tr>*:first-child]:static print:[&_tr>*:first-child]:w-auto print:[&_tr>*:first-child]:bg-transparent",
  "print:[&_tr>*:first-child]:before:hidden print:[&_tr>*:first-child]:after:hidden",
  "print:[&_th]:px-1.5 print:[&_th]:py-1 print:[&_th]:text-[0.75rem]",
  "print:[&_td]:px-1.5 print:[&_td]:py-1 print:[&_td]:text-[0.75rem]",
  "print:[&_tr>td:first-child]:text-left print:[&_tr>td:first-child]:w-[32%]",
];
