import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Standard utility function for combining dynamic and conditional Tailwind CSS classes
 * with merge resolution to avoid duplicate/conflicting utility class collisions.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
