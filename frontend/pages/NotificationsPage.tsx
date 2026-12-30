import React from 'react';
import { CheckCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { formatRelativeDate } from '../lib/utils';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';

export const NotificationsPage: React.FC = () => {
  const { state, markNotificationRead, markAllNotificationsRead } = useAppStore();
  const user = state.currentUser;
  if (!user) return null;

  const list = state.notifications.filter(
    (n) =>
      n.audienceRole === 'all' ||
      n.audienceRole === user.role ||
      (user.role === 'admin')
  ).filter((n) => !n.userId || n.userId === user.id || user.role === 'admin');

  const unread = list.filter((n) => !n.read).length;

  return (
    <DashboardShell
      pageTitle="Notifications"
      subtitle={`${unread} unread updates across opportunities, assessments, shortlists, and identity reveals.`}
      actions={
        unread > 0 ? (
          <Button variant="secondary" onClick={markAllNotificationsRead}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-3 max-w-3xl">
        {list.length === 0 ? (
          <Card className="p-10 text-center text-slate-400">
            You are all caught up — no notifications right now.
          </Card>
        ) : (
          list.map((n) => (
            <Card
              key={n.id}
              className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                n.read ? 'opacity-75' : 'border-violet-400/40'
              }`}
            >
              <div>
                <p className="text-xs text-cyan-300 capitalize">
                  {n.category.replace('-', ' ')} <span aria-hidden="true">·</span>{' '}
                  {formatRelativeDate(n.createdAt)}
                  {!n.read && <span className="text-violet-300"> · Unread</span>}
                </p>
                <h3 className="font-display text-base font-semibold text-white mt-1">{n.title}</h3>
                <p className="text-sm text-slate-300 mt-1 leading-relaxed">{n.message}</p>
              </div>
              {!n.read && (
                <Button size="sm" variant="ghost" onClick={() => markNotificationRead(n.id)}>
                  Mark read
                </Button>
              )}
            </Card>
          ))
        )}
      </div>
    </DashboardShell>
  );
};
