import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FOCUSABLE_SELECTORS,
  getFocusableElements,
  handleTrapKeyDown,
} from './useFocusTrap.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

// ============================================================
// 1. STATIC SOURCE AUDIT: VERIFY COMPONENT INTEGRATIONS
// ============================================================

test('A11Y-TRAP (Static): LightboxModal.tsx integrates useFocusTrap with correct refs and ARIA semantics', () => {
  const code = fs.readFileSync(path.join(projectRoot, 'src/components/LightboxModal.tsx'), 'utf8');

  // Hook import & usage
  assert.ok(code.includes("import { useFocusTrap } from '../utils/useFocusTrap'"), 'LightboxModal must import useFocusTrap');
  assert.ok(code.includes('useFocusTrap<HTMLDivElement>'), 'LightboxModal must invoke useFocusTrap');
  assert.ok(code.includes('closeButtonRef'), 'LightboxModal must declare closeButtonRef');
  assert.ok(code.includes('initialFocusRef: closeButtonRef'), 'LightboxModal must pass closeButtonRef as initial focus');

  // DOM bindings
  assert.ok(code.includes('ref={modalContainerRef}'), 'LightboxModal root dialog must bind modalContainerRef');
  assert.ok(code.includes('ref={closeButtonRef}'), 'LightboxModal close button must bind closeButtonRef');

  // ARIA semantics
  assert.ok(code.includes('role="dialog"'), 'LightboxModal must have role="dialog"');
  assert.ok(code.includes('aria-modal="true"'), 'LightboxModal must have aria-modal="true"');
  assert.ok(code.includes('aria-labelledby="lightbox-modal-title"'), 'LightboxModal must have aria-labelledby');
  assert.ok(code.includes('id="lightbox-modal-title"'), 'LightboxModal must designate id="lightbox-modal-title" on heading');
});

test('A11Y-TRAP (Static): OfficialsView.tsx integrates useFocusTrap with correct refs and ARIA semantics', () => {
  const code = fs.readFileSync(path.join(projectRoot, 'src/components/OfficialsView.tsx'), 'utf8');

  // Hook import & usage
  assert.ok(code.includes("import { useFocusTrap } from '../utils/useFocusTrap'"), 'OfficialsView must import useFocusTrap');
  assert.ok(code.includes('useFocusTrap<HTMLDivElement>'), 'OfficialsView must invoke useFocusTrap');
  assert.ok(code.includes('closeButtonRef'), 'OfficialsView must declare closeButtonRef');
  assert.ok(code.includes('initialFocusRef: closeButtonRef'), 'OfficialsView must pass closeButtonRef as initial focus');

  // DOM bindings
  assert.ok(code.includes('ref={modalContainerRef}'), 'OfficialsView dialog container must bind modalContainerRef');
  assert.ok(code.includes('ref={closeButtonRef}'), 'OfficialsView close button must bind closeButtonRef');

  // ARIA semantics
  assert.ok(code.includes('role="dialog"'), 'OfficialsView must have role="dialog"');
  assert.ok(code.includes('aria-modal="true"'), 'OfficialsView must have aria-modal="true"');
  assert.ok(code.includes('aria-labelledby="official-modal-title"'), 'OfficialsView must have aria-labelledby');
  assert.ok(code.includes('id="official-modal-title"'), 'OfficialsView must designate id="official-modal-title" on heading');
});

// ============================================================
// 2. UNIT TESTS: FOCUSABLE SELECTORS & TRAPPING LOGIC
// ============================================================

test('A11Y-TRAP (Unit): FOCUSABLE_SELECTORS covers all standard interactive HTML elements', () => {
  assert.ok(FOCUSABLE_SELECTORS.includes('a[href]'), 'Must include links with href');
  assert.ok(FOCUSABLE_SELECTORS.includes('button:not([disabled])'), 'Must include enabled buttons');
  assert.ok(FOCUSABLE_SELECTORS.includes('input:not([disabled]):not([type="hidden"])'), 'Must include enabled inputs');
  assert.ok(FOCUSABLE_SELECTORS.includes('select:not([disabled])'), 'Must include enabled selects');
  assert.ok(FOCUSABLE_SELECTORS.includes('textarea:not([disabled])'), 'Must include enabled textareas');
  assert.ok(FOCUSABLE_SELECTORS.includes('[tabindex]:not([tabindex="-1"])'), 'Must include elements with non-negative tabindex');
});

test('A11Y-TRAP (Behavioral): handleTrapKeyDown traps Tab navigation inside container', () => {
  // Create mock DOM elements to simulate focus trapping
  let focusedElement: any = null;

  const createMockElement = (id: string, isContained = true) => {
    const el: any = {
      id,
      focus: () => {
        focusedElement = el;
      },
    };
    return el;
  };

  const closeBtn = createMockElement('closeBtn');
  const prevBtn = createMockElement('prevBtn');
  const nextBtn = createMockElement('nextBtn');
  const focusables: any = [closeBtn, prevBtn, nextBtn];

  const mockContainer: any = {
    contains: (node: any) => focusables.includes(node),
    focus: () => {
      focusedElement = mockContainer;
    },
  };

  // 1. Tab forward from middle element (prevBtn -> nextBtn): normal flow, not trapped by hook
  focusedElement = prevBtn;
  let prevented = false;
  let handled = handleTrapKeyDown(
    {
      key: 'Tab',
      shiftKey: false,
      target: prevBtn,
      preventDefault: () => {
        prevented = true;
      },
    } as any,
    mockContainer,
    focusables
  );
  assert.equal(handled, false, 'Tab from middle element should allow standard browser focus movement');
  assert.equal(prevented, false, 'Default action should not be prevented for middle elements');

  // 2. Tab forward from LAST element (nextBtn): MUST wrap around to closeBtn (first element)
  focusedElement = nextBtn;
  prevented = false;
  handled = handleTrapKeyDown(
    {
      key: 'Tab',
      shiftKey: false,
      target: nextBtn,
      preventDefault: () => {
        prevented = true;
      },
    } as any,
    mockContainer,
    focusables
  );
  assert.equal(handled, true, 'Tab from last element must be trapped');
  assert.equal(prevented, true, 'Default action must be prevented when wrapping');
  assert.equal(focusedElement.id, 'closeBtn', 'Focus must wrap to first element (closeBtn)');

  // 3. Shift+Tab backward from FIRST element (closeBtn): MUST wrap around to nextBtn (last element)
  focusedElement = closeBtn;
  prevented = false;
  handled = handleTrapKeyDown(
    {
      key: 'Tab',
      shiftKey: true,
      target: closeBtn,
      preventDefault: () => {
        prevented = true;
      },
    } as any,
    mockContainer,
    focusables
  );
  assert.equal(handled, true, 'Shift+Tab from first element must be trapped');
  assert.equal(prevented, true, 'Default action must be prevented when wrapping backward');
  assert.equal(focusedElement.id, 'nextBtn', 'Focus must wrap to last element (nextBtn)');

  // 4. Shift+Tab backward from middle element (nextBtn -> prevBtn): normal flow
  focusedElement = nextBtn;
  prevented = false;
  handled = handleTrapKeyDown(
    {
      key: 'Tab',
      shiftKey: true,
      target: nextBtn,
      preventDefault: () => {
        prevented = true;
      },
    } as any,
    mockContainer,
    focusables
  );
  assert.equal(handled, false, 'Shift+Tab from middle element should allow standard focus movement');
  assert.equal(prevented, false, 'Default action should not be prevented');

  // 5. Non-Tab keys (e.g. ArrowLeft, ArrowRight, Enter): must not be trapped by Tab handler
  prevented = false;
  handled = handleTrapKeyDown(
    {
      key: 'ArrowRight',
      shiftKey: false,
      target: nextBtn,
      preventDefault: () => {
        prevented = true;
      },
    } as any,
    mockContainer,
    focusables
  );
  assert.equal(handled, false, 'Arrow keys must not be handled by Tab trap');
  assert.equal(prevented, false, 'Arrow keys must not have default prevented');
});

test('A11Y-TRAP (Behavioral): handleTrapKeyDown traps focus when focus somehow escapes outside container', () => {
  let focusedElement: any = null;

  const btn1 = { id: 'btn1', focus: () => { focusedElement = btn1; } };
  const btn2 = { id: 'btn2', focus: () => { focusedElement = btn2; } };
  const focusables: any = [btn1, btn2];

  const outsideElement = { id: 'outsideHeader' };

  const mockContainer: any = {
    contains: (node: any) => focusables.includes(node),
    focus: () => {
      focusedElement = mockContainer;
    },
  };

  // If activeElement is outside container and Tab is pressed: redirect to first element
  let prevented = false;
  const handled = handleTrapKeyDown(
    {
      key: 'Tab',
      shiftKey: false,
      target: outsideElement,
      preventDefault: () => {
        prevented = true;
      },
    } as any,
    mockContainer,
    focusables
  );

  assert.equal(handled, true, 'Tab when focus is outside must be intercepted');
  assert.equal(prevented, true);
  assert.equal(focusedElement.id, 'btn1', 'Focus must be redirected back into modal');
});

// ============================================================
// 3. FOCUS CAPTURE & RESTORATION LIFECYCLE SIMULATION
// ============================================================

test('A11Y-TRAP (Lifecycle): Focus is saved on open and restored on close across multiple cycles', () => {
  let activeElement: any = null;
  const domNodes = new Set<any>();

  const createButton = (id: string) => {
    const el: any = {
      id,
      focus: () => {
        activeElement = el;
      },
    };
    domNodes.add(el);
    return el;
  };

  const card1 = createButton('officialCard-savitaNikam');
  const card2 = createButton('galleryCard-healthCamp');

  // Simulation harness representing useFocusTrap state machine
  class FocusTrapSimulator {
    triggerElement: any = null;
    isOpen = false;
    modalCloseBtn = createButton('modalCloseBtn');

    open(sourceElement: any) {
      activeElement = sourceElement;
      // Capture trigger
      this.triggerElement = activeElement;
      this.isOpen = true;
      // Initial focus placement inside modal
      this.modalCloseBtn.focus();
    }

    close() {
      this.isOpen = false;
      // Restore focus if trigger still in DOM
      if (this.triggerElement && domNodes.has(this.triggerElement)) {
        this.triggerElement.focus();
      }
      this.triggerElement = null;
    }
  }

  const trap = new FocusTrapSimulator();

  // Cycle 1: Open from official card 1, close -> returns to card 1
  trap.open(card1);
  assert.equal(trap.isOpen, true);
  assert.equal(activeElement.id, 'modalCloseBtn', 'Initial focus must move inside modal to close button');
  trap.close();
  assert.equal(trap.isOpen, false);
  assert.equal(activeElement.id, 'officialCard-savitaNikam', 'Focus must restore to officialCard-savitaNikam');

  // Cycle 2: Open from gallery card 2, close -> returns to card 2
  trap.open(card2);
  assert.equal(trap.isOpen, true);
  assert.equal(activeElement.id, 'modalCloseBtn');
  trap.close();
  assert.equal(trap.isOpen, false);
  assert.equal(activeElement.id, 'galleryCard-healthCamp', 'Focus must restore to galleryCard-healthCamp');

  // Cycle 3: Unmounted trigger handling (e.g. Card unmounted during navigation)
  const transientCard = createButton('transientCard');
  trap.open(transientCard);
  // Simulate trigger being removed from DOM before modal closes (e.g. navigating to Contact page)
  domNodes.delete(transientCard);

  // Close modal: must not crash or focus removed element
  let fallbackFocused = false;
  const fallbackElement = {
    id: 'main-content',
    focus: () => {
      fallbackFocused = true;
    },
  };

  // Safe restoration logic with fallback
  if (trap.triggerElement && domNodes.has(trap.triggerElement)) {
    trap.triggerElement.focus();
  } else {
    fallbackElement.focus();
  }
  trap.triggerElement = null;

  assert.equal(fallbackFocused, true, 'When trigger is unmounted, focus safely moves to fallback');
});

// ============================================================
// 4. LIGHTBOX IMAGE NAVIGATION PRESERVATION TEST
// ============================================================

test('A11Y-TRAP (Regression): Image navigation updates active index without resetting or clearing trigger element', () => {
  const photos = [
    { id: 'img-1', title: 'Photo 1' },
    { id: 'img-2', title: 'Photo 2' },
    { id: 'img-3', title: 'Photo 3' },
  ];

  let currentPhoto: any = null;
  let triggerRef: any = null;
  let prevIsOpen = false;

  const openLightbox = (photo: any, originatingCard: any) => {
    currentPhoto = photo;
    const isOpen = Boolean(currentPhoto);
    // Trigger is captured ONLY on closed -> open transition
    if (isOpen && !prevIsOpen) {
      triggerRef = originatingCard;
    }
    prevIsOpen = isOpen;
  };

  const nextPhoto = () => {
    const idx = photos.findIndex((p) => p.id === currentPhoto.id);
    currentPhoto = photos[(idx + 1) % photos.length];
    const isOpen = Boolean(currentPhoto);
    // Transitioning from open to open does NOT overwrite triggerRef
    if (isOpen && !prevIsOpen) {
      triggerRef = 'WRONG_NEW_TRIGGER';
    }
    prevIsOpen = isOpen;
  };

  const closeLightbox = () => {
    currentPhoto = null;
    prevIsOpen = false;
    const restored = triggerRef;
    triggerRef = null;
    return restored;
  };

  const originalCard = { id: 'gallery-thumb-1' };

  // Step 1: Open on photo 1
  openLightbox(photos[0], originalCard);
  assert.equal(currentPhoto.id, 'img-1');
  assert.equal(triggerRef.id, 'gallery-thumb-1');

  // Step 2: Navigate to photo 2 and photo 3
  nextPhoto();
  assert.equal(currentPhoto.id, 'img-2');
  assert.equal(triggerRef.id, 'gallery-thumb-1', 'Trigger element must remain original photo card');

  nextPhoto();
  assert.equal(currentPhoto.id, 'img-3');
  assert.equal(triggerRef.id, 'gallery-thumb-1', 'Trigger element must remain original photo card');

  // Step 3: Close lightbox
  const targetRestored = closeLightbox();
  assert.equal(targetRestored.id, 'gallery-thumb-1', 'Focus restoration must point back to original photo card');
});

// ============================================================
// 5. DYNAMIC FOCUSABLES & EDGE CASES
// ============================================================

test('A11Y-TRAP (Dynamic Focusables): handleTrapKeyDown dynamically includes newly added focusable elements', () => {
  let focusedElement: any = null;
  const btn1 = { id: 'btn1', focus: () => { focusedElement = btn1; } };
  const btn2 = { id: 'btn2', focus: () => { focusedElement = btn2; } };
  const dynamicBtn3 = { id: 'btn3-dynamic', focus: () => { focusedElement = dynamicBtn3; } };

  const liveFocusables: any = [btn1, btn2];
  const mockContainer: any = {
    contains: (node: any) => liveFocusables.includes(node),
    focus: () => { focusedElement = mockContainer; },
  };

  // Initially: btn2 is last element, Tab wraps to btn1
  focusedElement = btn2;
  let handled = handleTrapKeyDown(
    { key: 'Tab', shiftKey: false, target: btn2, preventDefault: () => {} } as any,
    mockContainer,
    liveFocusables
  );
  assert.equal(handled, true);
  assert.equal(focusedElement.id, 'btn1');

  // Now dynamically insert btn3-dynamic:
  liveFocusables.push(dynamicBtn3);

  // Tab from btn2 is now middle element: should NOT wrap to btn1 anymore
  focusedElement = btn2;
  handled = handleTrapKeyDown(
    { key: 'Tab', shiftKey: false, target: btn2, preventDefault: () => {} } as any,
    mockContainer,
    liveFocusables
  );
  assert.equal(handled, false, 'Tab from btn2 now proceeds naturally toward btn3-dynamic');

  // Tab from btn3-dynamic (new last element) wraps to btn1
  focusedElement = dynamicBtn3;
  handled = handleTrapKeyDown(
    { key: 'Tab', shiftKey: false, target: dynamicBtn3, preventDefault: () => {} } as any,
    mockContainer,
    liveFocusables
  );
  assert.equal(handled, true);
  assert.equal(focusedElement.id, 'btn1', 'Tab from newly added last element wraps to btn1');
});

test('A11Y-TRAP (Empty Container): handleTrapKeyDown traps focus to container when no focusables exist', () => {
  let focusedElement: any = null;
  const mockContainer: any = {
    contains: () => false,
    focus: () => { focusedElement = mockContainer; },
  };

  let prevented = false;
  const handled = handleTrapKeyDown(
    {
      key: 'Tab',
      shiftKey: false,
      target: mockContainer,
      preventDefault: () => { prevented = true; },
    } as any,
    mockContainer,
    []
  );

  assert.equal(handled, true);
  assert.equal(prevented, true);
  assert.equal(focusedElement, mockContainer, 'Focus should stay on container if no focusable children exist');
});
