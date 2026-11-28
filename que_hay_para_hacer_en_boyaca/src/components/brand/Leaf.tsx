export const LEAF_PATH =
  "M 687 182 L 681 183 L 676 198 L 662 223 L 654 233 L 633 254 L 601 278 L 550 309 L 526 325 L 508 339 L 489 358 L 479 371 L 470 386 L 463 402 L 457 423 L 455 436 L 455 469 L 459 491 L 467 515 L 478 538 L 494 563 L 499 568 L 504 568 L 506 565 L 514 539 L 523 518 L 549 473 L 568 448 L 618 393 L 636 371 L 647 355 L 648 356 L 644 367 L 626 401 L 575 472 L 553 506 L 526 560 L 512 600 L 501 647 L 496 690 L 496 712 L 497 713 L 502 713 L 504 711 L 506 675 L 514 627 L 525 588 L 534 564 L 551 528 L 566 502 L 589 468 L 621 425 L 640 395 L 651 373 L 659 352 L 667 319 L 667 312 L 664 309 L 659 311 L 656 320 L 646 340 L 627 368 L 604 395 L 573 428 L 545 463 L 521 502 L 508 530 L 501 551 L 499 553 L 491 542 L 478 518 L 469 494 L 465 476 L 464 454 L 463 453 L 464 435 L 471 406 L 482 383 L 495 365 L 514 346 L 551 319 L 614 280 L 640 260 L 661 239 L 671 226 L 679 213 L 686 198 L 704 231 L 715 258 L 726 294 L 734 337 L 735 362 L 736 363 L 735 398 L 730 429 L 721 459 L 710 482 L 698 500 L 675 525 L 661 536 L 647 545 L 617 559 L 590 567 L 568 571 L 553 572 L 551 574 L 552 580 L 558 581 L 581 578 L 606 572 L 631 563 L 664 545 L 684 529 L 705 506 L 718 486 L 732 455 L 739 430 L 744 397 L 745 367 L 744 366 L 744 349 L 741 324 L 732 282 L 722 251 L 712 227 L 699 201 Z";

/** Hoja animada: se dibuja el trazo, se rellena y luego se mece. */
export function AnimatedLeaf({
  className = "",
  strokeOnly = false,
}: {
  className?: string;
  strokeOnly?: boolean;
}) {
  return (
    <svg viewBox="430 160 340 580" className={className} aria-hidden="true">
      <g className="leaf-sway">
        <path
          d={LEAF_PATH}
          pathLength={1}
          className={strokeOnly ? "leaf-stroke" : "leaf-stroke"}
          fill="currentColor"
          fillOpacity={strokeOnly ? 0 : undefined}
          stroke="currentColor"
          strokeWidth={6}
          strokeLinejoin="round"
          style={strokeOnly ? { animationName: "leaf-draw" } : undefined}
        />
      </g>
    </svg>
  );
}

export function Logo({ tone = "ink" }: { tone?: "ink" | "bone" }) {
  return (
    <span
      className={`group relative inline-flex items-center gap-2 ${tone === "bone" ? "text-bone" : "text-primary"}`}
    >
      <span className="relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full">
        <AnimatedLeaf className="h-9 w-9" />
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-glint bg-bone/40" />
      </span>
      <span className="font-display text-lg leading-none tracking-tight">
        ¿Qué hay pa' hacer
        <span className="block font-accent text-sm opacity-80">en Boyacá?</span>
      </span>
    </span>
  );
}
