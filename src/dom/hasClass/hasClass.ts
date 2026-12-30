/**
 * Checks if a given DOM element has a specific class.
 *
 * @param element - The DOM element to check.
 * @param className - The class name to look for.
 * @returns True if the element has the class, otherwise false.
 */
function hasClass(element: Element, className: string): boolean {
  if (!element || !element.classList || typeof className !== 'string') {
    return false;
  }
  const trimmed = className.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return false;
  }
  return element.classList.contains(trimmed);
}

export default hasClass;
