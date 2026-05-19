/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AgendaCategory = 'daily' | 'important';

export interface Agenda {
  id: string;
  title: string;
  description?: string;
  category: AgendaCategory;
  isUrgent: boolean;
  isCompleted: boolean;
  date: string; // ISO string
  createdAt: string; // ISO string
}

export interface MonthlyStats {
  total: number;
  completed: number;
  urgent: number;
  daily: number;
  important: number;
}
