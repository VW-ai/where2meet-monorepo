'use client';

import { useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { useUIStore } from '@/features/meeting/model/ui-store';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { eventClient } from '@/features/meeting/api';
import { APIError } from '@/lib/api/client';
import { eventEdits } from '@/features/meeting/lib/event-edits';
import { browserTimeZone, toLocalFields, type LocalFields } from '@/shared/lib/meeting-times';
import { defineMessages, useMessages } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: {
    noPermission: "You don't have permission to edit this event",
    failed: 'Failed to update event',
    title: 'Edit Event',
    close: 'Close',
    eventTitle: 'Event Title',
    titlePlaceholder: 'Enter event title',
    date: 'Date',
    time: 'Time',
    cancel: 'Cancel',
    saving: 'Saving...',
    save: 'Save Changes',
  },
  zh: {
    noPermission: '你没有编辑这个见面的权限',
    failed: '更新失败',
    title: '编辑见面',
    close: '关闭',
    eventTitle: '见面名称',
    titlePlaceholder: '输入见面名称',
    date: '日期',
    time: '时间',
    cancel: '取消',
    saving: '正在保存…',
    save: '保存修改',
  },
});

export function EditEventModal() {
  const t = useMessages(messages);
  const { isEditEventModalOpen, closeEditEventModal } = useUIStore();
  const { organizerToken, clearOrganizerToken } = useAuthStore();
  const { currentEvent, setCurrentEvent } = useMeetingStore();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [opened, setOpened] = useState<LocalFields>({ date: '', time: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize form with current event data
  useEffect(() => {
    if (currentEvent && isEditEventModalOpen) {
      setTitle(currentEvent.title || '');
      if (currentEvent.meetingTime) {
        const fields = toLocalFields(currentEvent.meetingTime);
        setDate(fields.date);
        setTime(fields.time);
        setOpened(fields);
      } else {
        setOpened({ date: '', time: '' });
      }
    }
  }, [currentEvent, isEditEventModalOpen]);

  // Handle escape key
  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeEditEventModal();
      }
    },
    [closeEditEventModal]
  );

  useEffect(() => {
    if (isEditEventModalOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isEditEventModalOpen, handleEscape]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEvent || !title.trim() || !organizerToken) return;

    setIsSubmitting(true);
    setError(null);

    try {
      // Call backend API with token
      const updatedEvent = await eventClient.update(
        currentEvent.id,
        eventEdits(
          title.trim(),
          opened,
          { date, time },
          browserTimeZone(),
          currentEvent.meetingTimeZone
        ),
        organizerToken
      );

      // Update local state with response
      setCurrentEvent(updatedEvent);
      closeEditEventModal();
    } catch (err) {
      if (err instanceof APIError) {
        if (err.status === 401 || err.status === 403) {
          setError(t.noPermission);
          clearOrganizerToken();
        } else {
          setError(err.message);
        }
      } else {
        setError(t.failed);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isEditEventModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={closeEditEventModal}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-foreground">{t.title}</h2>
          <button
            onClick={closeEditEventModal}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label={t.close}
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Event Title */}
          <div>
            <label
              htmlFor="event-title"
              className="block text-sm font-medium text-foreground mb-1.5"
            >
              {t.eventTitle}
            </label>
            <input
              id="event-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.titlePlaceholder}
              className="w-full px-4 py-3 rounded-xl border-2 border-border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-coral-500 transition-colors"
              required
            />
          </div>

          {/* Date */}
          <div>
            <label
              htmlFor="event-date"
              className="block text-sm font-medium text-foreground mb-1.5"
            >
              {t.date}
            </label>
            <input
              id="event-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-border bg-white text-foreground focus:outline-none focus:border-coral-500 transition-colors"
            />
          </div>

          {/* Time */}
          <div>
            <label
              htmlFor="event-time"
              className="block text-sm font-medium text-foreground mb-1.5"
            >
              {t.time}
            </label>
            <input
              id="event-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-border bg-white text-foreground focus:outline-none focus:border-coral-500 transition-colors"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-4">
            <button
              type="button"
              onClick={closeEditEventModal}
              className="flex-1 px-4 py-3 text-sm font-medium bg-white border-2 border-border text-foreground rounded-full hover:bg-gray-50 transition-all duration-200"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim() || !organizerToken}
              className="flex-1 px-4 py-3 text-sm font-medium bg-coral-500 text-white rounded-full hover:bg-coral-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isSubmitting ? t.saving : t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
